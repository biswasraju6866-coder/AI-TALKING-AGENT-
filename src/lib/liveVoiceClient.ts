import type { KnowledgeNote, SupportedLanguage, ToneOfVoice, VoiceName } from '../types';

export type LiveConnectionState = 'idle' | 'connecting' | 'live' | 'needs-gesture' | 'error';

export interface LiveSessionConfig {
  voiceName: VoiceName;
  language: SupportedLanguage;
  customLanguage: string;
  tone: ToneOfVoice;
  assistantName: string;
  activePersonaId: string;
  knowledgeNotes: KnowledgeNote[];
  greet?: boolean;
}

export interface LiveVoiceCallbacks {
  onStateChange: (state: LiveConnectionState) => void;
  onSpeakingChange: (speaking: boolean) => void;
  onInputTranscript: (chunk: string) => void;
  onOutputTranscript: (chunk: string) => void;
  onTurnComplete: () => void;
  onAudioLevel: (level: number) => void;
  onMicLevel: (level: number) => void;
  onError: (message: string) => void;
}

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Int16Array {
  if (inputSampleRate === 16000) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const clamped = Math.max(-1, Math.min(1, input[i]));
      out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    }
    return out;
  }
  const ratio = inputSampleRate / 16000;
  const outLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Int16Array(outLength);
  for (let i = 0; i < outLength; i += 1) {
    const idx = i * ratio;
    const low = Math.floor(idx);
    const high = Math.min(input.length - 1, low + 1);
    const frac = idx - low;
    const sample = input[low] * (1 - frac) + input[high] * frac;
    const clamped = Math.max(-1, Math.min(1, sample));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out;
}

function int16ToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm24kToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = Math.floor(len / 2);
  const float32 = new Float32Array(samples);
  for (let i = 0; i < samples; i += 1) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

/**
 * Full-duplex hands-free Gemini 4 Live audio controller.
 * - Continuously captures 16kHz PCM mic audio with echo cancellation (no push-to-talk switch!)
 * - Schedules gapless 24kHz PCM audio output with instantaneous barge-in interruption
 * - Drives 60fps real-time lip-sync amplitude from AnalyserNode
 */
export class LiveVoiceClient {
  private ws: WebSocket | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private outputAnalyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private scheduledSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private rafId = 0;
  private isMutedMic = false;
  private isSpeaking = false;
  private isConnected = false;
  private callbacks: LiveVoiceCallbacks;

  constructor(callbacks: LiveVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  public get connected(): boolean {
    return this.isConnected && this.ws?.readyState === WebSocket.OPEN;
  }

  public setMicMuted(muted: boolean): void {
    this.isMutedMic = muted;
    if (muted) {
      this.callbacks.onMicLevel(0);
    }
  }

  public async connect(config: LiveSessionConfig): Promise<boolean> {
    this.disconnect();
    this.callbacks.onStateChange('connecting');

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      const outputCtx = new AudioCtx({ sampleRate: 24000 });
      const inputCtx = new AudioCtx({ sampleRate: 16000 });

      // Attempt resume; if browser requires user interaction, flag needs-gesture cleanly
      if (outputCtx.state === 'suspended') {
        await outputCtx.resume().catch(() => {});
      }
      if (inputCtx.state === 'suspended') {
        await inputCtx.resume().catch(() => {});
      }
      if (outputCtx.state === 'suspended' || inputCtx.state === 'suspended') {
        await outputCtx.close().catch(() => {});
        await inputCtx.close().catch(() => {});
        this.callbacks.onStateChange('needs-gesture');
        return false;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        await outputCtx.close().catch(() => {});
        await inputCtx.close().catch(() => {});
        this.callbacks.onError('Microphone is not supported in this browser.');
        this.callbacks.onStateChange('error');
        return false;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      this.outputCtx = outputCtx;
      this.inputCtx = inputCtx;
      this.micStream = stream;

      const analyser = outputCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      analyser.connect(outputCtx.destination);
      this.outputAnalyser = analyser;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProto}//${window.location.host}/api/live`;
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      const readyPromise = new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean) => {
          if (!settled) {
            settled = true;
            resolve(ok);
          }
        };

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'start',
              ...config,
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
            };

            if (msg.type === 'ready') {
              this.isConnected = true;
              this.startMicStreaming();
              this.startOutputLevelMonitor();
              this.callbacks.onStateChange('live');
              finish(true);
              return;
            }

            if (msg.type === 'audio' && msg.data) {
              this.schedulePcmChunk(msg.data);
              return;
            }

            if (msg.type === 'interrupted') {
              this.clearPlaybackQueue();
              return;
            }

            if (msg.type === 'inputTranscript' && msg.text) {
              this.callbacks.onInputTranscript(msg.text);
              return;
            }

            if (msg.type === 'outputTranscript' && msg.text) {
              this.callbacks.onOutputTranscript(msg.text);
              return;
            }

            if (msg.type === 'turnComplete') {
              this.callbacks.onTurnComplete();
              return;
            }

            if (msg.type === 'error') {
              this.callbacks.onError(msg.message || 'Live voice session error.');
              this.callbacks.onStateChange('error');
              finish(false);
              return;
            }

            if (msg.type === 'closed') {
              this.disconnect();
              finish(false);
            }
          } catch {
            // Ignore malformed WS frame
          }
        };

        ws.onerror = () => {
          this.callbacks.onError('Could not connect to live voice server.');
          this.callbacks.onStateChange('error');
          finish(false);
        };

        ws.onclose = () => {
          if (this.ws === ws) {
            this.isConnected = false;
            this.clearPlaybackQueue();
            this.callbacks.onStateChange('idle');
          }
          finish(false);
        };
      });

      return await readyPromise;
    } catch (err: unknown) {
      this.disconnect();
      const name = (err as { name?: string })?.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        this.callbacks.onStateChange('needs-gesture');
        return false;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to start hands-free live voice.';
      this.callbacks.onError(message);
      this.callbacks.onStateChange('error');
      return false;
    }
  }

  private startMicStreaming(): void {
    if (!this.inputCtx || !this.micStream || !this.ws) return;
    const source = this.inputCtx.createMediaStreamSource(this.micStream);
    const processor = this.inputCtx.createScriptProcessor(2048, 1, 1);

    // Connect through silent gain so ScriptProcessor runs without feeding mic back to speakers
    const silentGain = this.inputCtx.createGain();
    silentGain.gain.value = 0;

    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(this.inputCtx.destination);

    this.sourceNode = source;
    this.processorNode = processor;

    const sampleRate = this.inputCtx.sampleRate;

    processor.onaudioprocess = (e) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN || this.isMutedMic) return;
      const inputData = e.inputBuffer.getChannelData(0);

      // Compute RMS mic level for subtle listening UI feedback
      let sumSq = 0;
      for (let i = 0; i < inputData.length; i += 4) {
        sumSq += inputData[i] * inputData[i];
      }
      const rms = Math.sqrt(sumSq / (inputData.length / 4));
      this.callbacks.onMicLevel(Math.min(1, rms * 4.5));

      const pcm16 = downsampleTo16k(inputData, sampleRate);
      const base64 = int16ToBase64(pcm16);
      this.ws.send(JSON.stringify({ type: 'audio', data: base64 }));
    };
  }

  private schedulePcmChunk(base64Pcm: string): void {
    if (!this.outputCtx || !this.outputAnalyser) return;
    if (this.outputCtx.state === 'suspended') {
      void this.outputCtx.resume();
    }

    const floatSamples = base64Pcm24kToFloat32(base64Pcm);
    if (floatSamples.length === 0) return;

    const buffer = this.outputCtx.createBuffer(1, floatSamples.length, 24000);
    buffer.copyToChannel(floatSamples, 0);

    const src = this.outputCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.outputAnalyser);

    const now = this.outputCtx.currentTime;
    const startAt = Math.max(now + 0.015, this.nextStartTime);
    this.nextStartTime = startAt + buffer.duration;

    this.scheduledSources.add(src);
    if (!this.isSpeaking) {
      this.isSpeaking = true;
      this.callbacks.onSpeakingChange(true);
    }

    src.onended = () => {
      this.scheduledSources.delete(src);
      if (this.scheduledSources.size === 0 && this.isSpeaking) {
        this.isSpeaking = false;
        this.callbacks.onSpeakingChange(false);
        this.callbacks.onAudioLevel(0);
      }
    };

    src.start(startAt);
  }

  private startOutputLevelMonitor(): void {
    if (!this.outputAnalyser) return;
    const analyser = this.outputAnalyser;
    const data = new Uint8Array(analyser.fftSize);

    const loop = () => {
      if (!this.isConnected) return;
      if (this.isSpeaking) {
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i += 1) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        this.callbacks.onAudioLevel(Math.min(1, rms * 4.2));
      } else {
        this.callbacks.onAudioLevel(0);
      }
      this.rafId = window.requestAnimationFrame(loop);
    };

    this.rafId = window.requestAnimationFrame(loop);
  }

  public clearPlaybackQueue(): void {
    for (const src of this.scheduledSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    this.scheduledSources.clear();
    this.nextStartTime = 0;
    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.callbacks.onSpeakingChange(false);
    }
    this.callbacks.onAudioLevel(0);
  }

  public sendText(text: string): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify({ type: 'text', text }));
    return true;
  }

  public updateContext(config: LiveSessionConfig): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'contextUpdate', ...config }));
  }

  public disconnect(): void {
    this.isConnected = false;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.clearPlaybackQueue();

    if (this.processorNode) {
      try {
        this.processorNode.onaudioprocess = null;
        this.processorNode.disconnect();
      } catch {
        // Ignore
      }
      this.processorNode = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore
      }
      this.sourceNode = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.inputCtx) {
      this.inputCtx.close().catch(() => {});
      this.inputCtx = null;
    }
    if (this.outputCtx) {
      this.outputCtx.close().catch(() => {});
      this.outputCtx = null;
    }
    this.outputAnalyser = null;

    if (this.ws) {
      const sock = this.ws;
      this.ws = null;
      try {
        sock.close();
      } catch {
        // Ignore
      }
    }
    this.callbacks.onMicLevel(0);
    this.callbacks.onAudioLevel(0);
  }
}
