import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  ChevronRight,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SUPPORTED_LANGUAGES, VOICE_OPTIONS } from '../data/defaults';
import type { LiveConnectionState } from '../lib/liveVoiceClient';
import type {
  AgentState,
  AssistantProfile,
  BriefingMessage,
  SupportedLanguage,
  TraitMode,
  VoiceName,
} from '../types';

interface HolographicAvatarStageProps {
  profile: AssistantProfile;
  activeAgent: AgentState;
  latestBriefing: BriefingMessage;
  liveTranscriptText: string;
  userHeardText: string;
  liveState: LiveConnectionState;
  isMicMuted: boolean;
  isThinking: boolean;
  isSpeaking: boolean;
  audioLevelRef: React.RefObject<number>;
  micLevelRef: React.RefObject<number>;
  isStreamConnected: boolean;
  errorMessage: string | null;
  askPlaceholder: string;
  sendLabel: string;
  onToggleTrait: (trait: TraitMode) => void;
  onToggleAutoSpeak: () => void;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onChangeCustomLanguage: (customLang: string) => void;
  onSelectVoice: (voice: VoiceName) => void;
  onToggleLiveMic: () => void;
  onWakeLive: () => void;
  onSyncNow: () => void;
  onAskAvatar: (prompt: string) => void;
}

const TRAIT_META: Array<{
  id: TraitMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'smart', label: 'SMART', icon: Brain },
  { id: 'adaptive', label: 'ADAPTIVE', icon: Shuffle },
  { id: 'secure', label: 'SECURE', icon: ShieldCheck },
];

interface HoloParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: number;
  phase: number;
}

export const HolographicAvatarStage: React.FC<HolographicAvatarStageProps> = ({
  profile,
  activeAgent,
  latestBriefing,
  liveTranscriptText,
  userHeardText,
  liveState,
  isMicMuted,
  isThinking,
  isSpeaking,
  audioLevelRef,
  micLevelRef,
  isStreamConnected,
  errorMessage,
  askPlaceholder,
  sendLabel,
  onToggleTrait,
  onToggleAutoSpeak,
  onSelectLanguage,
  onChangeCustomLanguage,
  onSelectVoice,
  onToggleLiveMic,
  onWakeLive,
  onSyncNow,
  onAskAvatar,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [expandedBriefing, setExpandedBriefing] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const avatarLayerRef = useRef<HTMLDivElement | null>(null);
  const pedestalAuraRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerCurrent = useRef({ x: 0, y: 0 });
  const isSpeakingRef = useRef(isSpeaking);
  const isThinkingRef = useRef(isThinking);
  const isLiveRef = useRef(liveState === 'live' && !isMicMuted);

  isSpeakingRef.current = isSpeaking;
  isThinkingRef.current = isThinking;
  isLiveRef.current = liveState === 'live' && !isMicMuted;

  // Subtle global pointer tracking for lifelike 3D parallax
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.38;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.45)));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.45)));
      pointerTarget.current = { x: dx, y: dy };
    };

    const handlePointerLeave = () => {
      pointerTarget.current = { x: 0, y: 0 };
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  // Clean 60fps animation engine (pure untouched face — breathing, 3D sway, pedestal audio rings & rising motes)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    const particles: HoloParticle[] = Array.from({ length: 42 }, () => ({
      x: 0.18 + Math.random() * 0.64,
      y: 0.14 + Math.random() * 0.78,
      vx: (Math.random() - 0.5) * 0.00042,
      vy: -(0.00065 + Math.random() * 0.0013),
      radius: 0.9 + Math.random() * 2.0,
      alpha: 0.24 + Math.random() * 0.62,
      hue: Math.random() > 0.35 ? 196 : 258,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let smoothLevel = 0;
    let smoothMic = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = (now - startTime) * 0.001;
      const speaking = isSpeakingRef.current;
      const thinking = isThinkingRef.current;
      const liveListening = isLiveRef.current;

      const rawLevel = speaking ? audioLevelRef.current ?? 0 : 0;
      const rawMic = liveListening && !speaking ? micLevelRef.current ?? 0 : 0;

      smoothLevel += (rawLevel - smoothLevel) * (rawLevel > smoothLevel ? 0.38 : 0.14);
      smoothMic += (rawMic - smoothMic) * 0.22;

      pointerCurrent.current.x += (pointerTarget.current.x - pointerCurrent.current.x) * 0.065;
      pointerCurrent.current.y += (pointerTarget.current.y - pointerCurrent.current.y) * 0.065;

      const px = pointerCurrent.current.x;
      const py = pointerCurrent.current.y;

      // Subtle, natural organic breathing + gentle conversational sway
      const breath = Math.sin(t * 1.45) * 0.5 + Math.sin(t * 0.68) * 0.5;
      const sway = Math.sin(t * 0.8) * 0.9;
      const speakMotionY = speaking ? -smoothLevel * 2.4 : 0;
      const speakTurn = speaking ? Math.sin(t * 2.8) * (0.8 + smoothLevel * 1.5) : 0;
      const scale = thinking ? 1.015 : speaking ? 1.006 + smoothLevel * 0.01 : 1.0;

      const rotY = px * 4.2 + sway * 0.55 + speakTurn;
      const rotX = -py * 2.8 + breath * 0.55;
      const rotZ = sway * 0.32;
      const transY = breath * -2.2 + speakMotionY;
      const transX = px * 2.8 + sway * 0.7;
      const breathScaleY = 1 + breath * 0.0055 + smoothLevel * 0.006;

      if (avatarLayerRef.current) {
        avatarLayerRef.current.style.transform = `perspective(980px) translate3d(${transX.toFixed(
          2
        )}px, ${transY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(
          2
        )}deg) rotateZ(${rotZ.toFixed(2)}deg) scale3d(${scale.toFixed(4)}, ${(
          scale * breathScaleY
        ).toFixed(4)}, 1)`;
      }

      if (pedestalAuraRef.current) {
        const energy = Math.max(smoothLevel, smoothMic * 0.7);
        pedestalAuraRef.current.style.opacity = (0.14 + energy * 0.52).toFixed(3);
      }

      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w > 0 && h > 0) {
          const targetW = Math.round(w * dpr);
          const targetH = Math.round(h * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, w, h);

          const pedX = w * 0.5;
          const pedY = h * 0.892;
          const energy = Math.max(smoothLevel, smoothMic * 0.65);

          // Soft volumetric light cone rising from circular pedestal
          const beamAlpha = 0.065 + energy * 0.13 + (thinking ? 0.06 : 0);
          const coneGrad = ctx.createLinearGradient(pedX, pedY, pedX, h * 0.3);
          coneGrad.addColorStop(0, `rgba(56, 189, 248, ${(beamAlpha * 1.55).toFixed(3)})`);
          coneGrad.addColorStop(0.55, `rgba(129, 140, 248, ${(beamAlpha * 0.65).toFixed(3)})`);
          coneGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(pedX - w * 0.22, pedY);
          ctx.lineTo(pedX + w * 0.22, pedY);
          ctx.lineTo(pedX + w * 0.33, h * 0.28);
          ctx.lineTo(pedX - w * 0.33, h * 0.28);
          ctx.closePath();
          ctx.fill();

          // Rotating luminous plasma arcs on pedestal
          const ringRx = w * (0.28 + energy * 0.04);
          const ringRy = h * (0.038 + energy * 0.007);
          ctx.lineWidth = 1.6 + energy * 1.6;

          const arc1Start = t * (speaking ? 2.3 : liveListening ? 1.25 : 0.7);
          ctx.strokeStyle =
            smoothMic > 0.08 && !speaking
              ? `rgba(52, 211, 153, ${(0.5 + smoothMic * 0.45).toFixed(3)})`
              : `rgba(56, 189, 248, ${(0.45 + smoothLevel * 0.48).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(pedX, pedY, ringRx, ringRy, 0, arc1Start, arc1Start + Math.PI * 0.72);
          ctx.stroke();

          const arc2Start = -t * (speaking ? 1.85 : 0.58) + 1.2;
          ctx.strokeStyle = `rgba(167, 139, 250, ${(0.38 + energy * 0.45).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(
            pedX,
            pedY,
            ringRx * 1.16,
            ringRy * 1.18,
            0,
            arc2Start,
            arc2Start + Math.PI * 0.65
          );
          ctx.stroke();

          // Audio-reactive expanding ripple wave on pedestal when speaking or hearing user
          if (speaking || smoothMic > 0.07 || thinking) {
            const pulsePhase = (t * (speaking ? 1.65 : 1.2)) % 1;
            const expand = 0.76 + pulsePhase * 0.74;
            const rippleAlpha = (1 - pulsePhase) * (0.26 + energy * 0.55);
            ctx.strokeStyle =
              smoothMic > 0.07 && !speaking
                ? `rgba(52, 211, 153, ${rippleAlpha.toFixed(3)})`
                : `rgba(103, 232, 249, ${rippleAlpha.toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(pedX, pedY, ringRx * expand, ringRy * expand, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Rising holographic light motes
          const speedBoost = speaking ? 2.0 + smoothLevel * 2.6 : liveListening ? 1.25 + smoothMic * 1.4 : 1.0;
          for (const p of particles) {
            p.y += p.vy * speedBoost;
            p.x += p.vx + Math.sin(t * 1.5 + p.phase) * 0.00024;

            if (p.y < 0.11 || p.x < 0.1 || p.x > 0.9) {
              p.y = 0.88 + Math.random() * 0.04;
              p.x = 0.25 + Math.random() * 0.5;
            }

            const verticalFade =
              p.y > 0.78
                ? (0.92 - p.y) / 0.14
                : p.y < 0.25
                ? (p.y - 0.11) / 0.14
                : 1;
            const shimmer = 0.65 + 0.35 * Math.sin(t * 3.2 + p.phase);
            const alpha = Math.max(
              0,
              Math.min(0.9, p.alpha * verticalFade * shimmer * (1 + energy * 0.55))
            );

            ctx.fillStyle = `hsla(${p.hue}, 95%, 78%, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x * w, p.y * h, p.radius * (1 + energy * 0.3), 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [audioLevelRef, micLevelRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isThinking) return;
    onAskAvatar(trimmed);
    setInputValue('');
  };

  const isBn = profile.language === 'বাংলা' || profile.language === 'বাংলা + EN';
  const displayedSpeech = liveTranscriptText.trim() || latestBriefing.text;

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      {/* Ambient volumetric halo behind the holographic projection */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-x-6 -top-8 bottom-24 rounded-full blur-3xl transition-opacity duration-500 ${
          isSpeaking || liveState === 'live' ? 'opacity-95' : 'opacity-72'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 62% 52% at 50% 45%, rgba(88, 118, 255, 0.38), rgba(56, 189, 248, 0.18) 55%, transparent 80%)',
        }}
      />

      {/* Primary Holographic Viewport Container */}
      <div
        ref={stageRef}
        className="relative w-full max-w-[470px] aspect-[339/424] select-none"
      >
        <div
          className={`pointer-events-none absolute inset-x-[3.5%] top-[0.5%] bottom-[17.5%] rounded-[24px] border z-10 transition-colors duration-300 ${
            isSpeaking
              ? 'border-cyan-300/50 shadow-[0_0_58px_-8px_rgba(56,189,248,0.6),inset_0_1px_0_rgba(199,210,254,0.32)]'
              : liveState === 'live' && !isMicMuted
              ? 'border-emerald-300/35 shadow-[0_0_50px_-10px_rgba(52,211,153,0.32),inset_0_1px_0_rgba(199,210,254,0.25)]'
              : 'border-indigo-300/25 shadow-[0_0_50px_-10px_rgba(79,112,255,0.45),inset_0_1px_0_rgba(199,210,254,0.22)]'
          }`}
        />

        {/* Pure, Untouched 3D Holographic Avatar + Subtle Breathing & Pedestal Canvas */}
        <div className="relative w-full h-full overflow-hidden rounded-[26px] holo-stage-mask">
          <div
            ref={avatarLayerRef}
            className="absolute inset-0 will-change-transform origin-[50%_78%]"
          >
            <img
              src="/assets/aistudio/image_5b247da7.png"
              alt={`${profile.name} holographic AI manager avatar`}
              referrerPolicy="no-referrer"
              draggable={false}
              className={`absolute max-w-none transition-[filter] duration-300 ${
                isSpeaking ? 'brightness-[1.08] saturate-[1.06]' : 'brightness-100'
              }`}
              style={{
                width: '217.4%',
                height: '138.9%',
                left: '-60.87%',
                top: '-11.81%',
              }}
            />

            {/* Soft pedestal/collar ambient glow ONLY (zero overlays on face/mouth/eyes) */}
            <div
              ref={pedestalAuraRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-[28%] right-[28%] top-[54%] bottom-[16%] rounded-full opacity-15"
              style={{
                background:
                  'radial-gradient(ellipse 68% 58% at 50% 60%, rgba(56, 189, 248, 0.45), rgba(139, 92, 246, 0.18) 58%, transparent 82%)',
                filter: 'blur(14px)',
                mixBlendMode: 'screen',
              }}
            />
          </div>

          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[6%] top-[4%] bottom-[22%] overflow-hidden rounded-[22px] z-[6]"
          >
            <div className="h-24 w-full bg-gradient-to-b from-transparent via-cyan-300/12 to-transparent animate-holo-scan" />
          </div>
        </div>

        {/* 1. TOP-LEFT OVERLAY: Live AI Manager Header Badge */}
        <div className="absolute left-[4.8%] top-[1.6%] z-20 flex items-center gap-2.5 rounded-xl bg-[#0b122d] border border-indigo-400/35 px-3.5 py-2 shadow-[0_6px_24px_rgba(6,10,28,0.85)] min-w-[53%]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/30 to-cyan-400/30 text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-xs sm:text-[13px] font-semibold tracking-[0.08em] text-white truncate uppercase">
                {profile.name} · AI MANAGER
              </span>
              {(liveState === 'live' || isStreamConnected) && (
                <span
                  title={liveState === 'live' ? 'Hands-free Live Voice Active' : 'Agent Stream Connected'}
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    liveState === 'live'
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]'
                      : 'bg-cyan-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]'
                  }`}
                />
              )}
            </div>
            <div className="text-[10px] text-indigo-200/80 truncate">
              {liveState === 'connecting'
                ? 'Connecting Live Voice...'
                : isSpeaking
                ? `Speaking · ${profile.voiceName}`
                : liveState === 'live'
                ? isMicMuted
                  ? 'Live · Mic Muted'
                  : 'Live · Listening Hands-Free'
                : activeAgent.name}
            </div>
          </div>
          <button
            type="button"
            onClick={onSyncNow}
            title="Sync all 11 agents now"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-indigo-200/80 hover:bg-indigo-500/20 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isThinking ? 'animate-spin text-cyan-300' : ''}`} />
          </button>
        </div>

        {/* 2. LEFT OVERLAY: Always-On Live Voice Status / Quick Toggle */}
        <button
          type="button"
          onClick={liveState === 'live' ? onToggleLiveMic : onWakeLive}
          aria-pressed={liveState === 'live' && !isMicMuted}
          title={
            liveState === 'live'
              ? isMicMuted
                ? 'Unmute hands-free microphone'
                : 'Hands-free live mic is ON (click to mute)'
              : 'Turn ON always-on live voice conversation'
          }
          className={`absolute left-[6.8%] top-[24.2%] z-20 flex flex-col items-center justify-center w-[22.5%] h-[17.5%] rounded-2xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            liveState === 'live' && !isMicMuted
              ? 'bg-[#0f1d3e] border-emerald-400/65 text-emerald-200 shadow-[0_0_24px_-4px_rgba(52,211,153,0.55)]'
              : liveState === 'connecting'
              ? 'bg-[#111c45] border-cyan-400/60 text-cyan-200'
              : 'bg-[#0b112a] border-indigo-400/32 text-indigo-200/90 hover:border-cyan-400/60 hover:text-white'
          }`}
        >
          {liveState === 'connecting' ? (
            <Loader2 className="h-5 w-5 mb-1 text-cyan-300 animate-spin" />
          ) : isSpeaking ? (
            <div className="flex items-end gap-1 h-5 mb-1">
              <span className="w-1 h-5 rounded-full bg-cyan-300 animate-voice-bar" />
              <span
                className="w-1 h-5 rounded-full bg-violet-300 animate-voice-bar"
                style={{ animationDelay: '0.18s' }}
              />
              <span
                className="w-1 h-5 rounded-full bg-cyan-300 animate-voice-bar"
                style={{ animationDelay: '0.32s' }}
              />
              <span
                className="w-1 h-5 rounded-full bg-indigo-300 animate-voice-bar"
                style={{ animationDelay: '0.12s' }}
              />
            </div>
          ) : liveState === 'live' && !isMicMuted ? (
            <Mic className="h-5 w-5 mb-1 text-emerald-300" />
          ) : liveState === 'live' && isMicMuted ? (
            <MicOff className="h-5 w-5 mb-1 text-rose-300" />
          ) : (
            <Radio className="h-5 w-5 mb-1 text-cyan-300" />
          )}
          <span className="text-[10px] font-semibold tracking-wide whitespace-nowrap">
            {liveState === 'connecting'
              ? 'Starting...'
              : isSpeaking
              ? 'Speaking'
              : liveState === 'live'
              ? isMicMuted
                ? 'Mic Muted'
                : 'Live On'
              : 'Go Live'}
          </span>
        </button>

        {/* 3. RIGHT OVERLAY: Live Real-Time Speech & Agent Briefing Bubble */}
        <motion.div
          layout
          className={`absolute right-[0.6%] top-[12.2%] z-20 rounded-2xl bg-[#0a1029]/96 border border-indigo-400/35 shadow-[0_14px_36px_rgba(4,8,24,0.9)] backdrop-blur-xl transition-all duration-200 ${
            expandedBriefing ? 'w-[60%] max-h-[54%]' : 'w-[38.5%] min-h-[34.5%] max-h-[48%]'
          } flex flex-col`}
        >
          <div
            aria-hidden="true"
            className="absolute -left-2 bottom-6 h-3.5 w-3.5 rotate-45 border-l border-b border-indigo-400/35 bg-[#0a1029]"
          />

          <div className="flex items-center justify-between gap-1 px-3 pt-2.5 pb-1.5 border-b border-indigo-400/15">
            <span className="text-[10px] font-semibold tracking-wider text-violet-300 uppercase truncate">
              {liveState === 'live' ? `${profile.name} · LIVE` : `${profile.name} Brief`}
            </span>
            <button
              type="button"
              onClick={() => setExpandedBriefing((prev) => !prev)}
              className="text-[10px] text-indigo-300/80 hover:text-white transition-colors whitespace-nowrap shrink-0 rounded px-1"
            >
              {expandedBriefing ? 'Compact' : 'Expand'}
            </button>
          </div>

          <div className="px-3 py-2 overflow-y-auto subtle-scroll flex-1">
            {userHeardText && (
              <div className="mb-1.5 pb-1.5 border-b border-indigo-400/15 text-[10.5px] text-emerald-300/90 leading-snug">
                You: “{userHeardText}”
              </div>
            )}

            <AnimatePresence mode="wait">
              {isThinking ? (
                <motion.div
                  key="thinking"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-2 py-1"
                >
                  <p className="text-[11.5px] leading-relaxed text-indigo-100/90">
                    Checking live status with {activeAgent.name}...
                  </p>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded bg-indigo-400/20 animate-pulse" />
                    <div className="h-2 w-4/5 rounded bg-violet-400/20 animate-pulse" />
                  </div>
                </motion.div>
              ) : errorMessage ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-[11.5px] leading-relaxed text-rose-300"
                >
                  {errorMessage}
                </motion.div>
              ) : (
                <motion.div
                  key={liveTranscriptText ? 'live-stream' : latestBriefing.id}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-2"
                >
                  <p className="text-[11.5px] sm:text-[12px] leading-[1.48] text-slate-100/95">
                    {displayedSpeech}
                  </p>

                  {!liveTranscriptText &&
                    latestBriefing.actionItems &&
                    latestBriefing.actionItems.length > 0 && (
                      <div className="pt-1.5 border-t border-indigo-400/15 space-y-1">
                        {latestBriefing.actionItems
                          .slice(0, expandedBriefing ? 3 : 2)
                          .map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => onAskAvatar(item)}
                              className="w-full text-left flex items-start gap-1 text-[10.5px] leading-snug text-indigo-200/85 hover:text-cyan-200 transition-colors"
                            >
                              <ChevronRight className="h-3 w-3 mt-0.5 shrink-0 text-violet-400" />
                              <span className="line-clamp-2">{item}</span>
                            </button>
                          ))}
                      </div>
                    )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* 4. BOTTOM OF GLASS FRAME OVERLAY: Interactive SMART / ADAPTIVE / SECURE toggles */}
        <div className="absolute left-[9.5%] right-[9.5%] top-[69.2%] z-20 grid grid-cols-3 gap-2">
          {TRAIT_META.map(({ id, label, icon: Icon }) => {
            const active = profile.traits[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggleTrait(id)}
                aria-pressed={active}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-[10.5px] sm:text-[11px] font-semibold tracking-[0.07em] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  active
                    ? 'bg-[#101c44] border border-cyan-400/55 text-white shadow-[0_0_20px_-4px_rgba(56,189,248,0.55),inset_0_1px_0_rgba(255,255,255,0.16)]'
                    : 'bg-[#0b112a]/95 border border-indigo-400/22 text-slate-400 hover:text-slate-200 hover:border-indigo-400/40'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-500'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ALWAYS-ON HANDS-FREE LIVE VOICE BAR + LANGUAGE & 5-VOICE CONTROLS */}
      <div className="relative z-20 -mt-1 w-full max-w-[530px] rounded-2xl bg-[#0c1129]/92 border border-indigo-400/24 px-3 py-2.5 space-y-2 shadow-[0_14px_34px_rgba(3,6,20,0.82)]">
        {/* Hands-free Live Status Banner — wakes automatically on first tap if browser paused autoplay */}
        {liveState !== 'live' ? (
          <button
            type="button"
            onClick={onWakeLive}
            disabled={liveState === 'connecting'}
            className="w-full flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-violet-600/30 via-indigo-600/25 to-cyan-500/25 border border-cyan-400/45 px-3 py-2 text-left hover:border-cyan-300/75 transition-all"
          >
            <div className="flex items-center gap-2 min-w-0">
              {liveState === 'connecting' ? (
                <Loader2 className="h-4 w-4 shrink-0 text-cyan-300 animate-spin" />
              ) : (
                <Mic className="h-4 w-4 shrink-0 text-cyan-300" />
              )}
              <span className="text-xs font-medium text-white truncate">
                {liveState === 'connecting'
                  ? isBn
                    ? 'হ্যান্ডস-ফ্রি লাইভ ভয়েস চালু হচ্ছে...'
                    : 'Starting hands-free Live Voice...'
                  : isBn
                  ? 'একবার ক্লিক করুন — অবতার অন হয়ে সরাসরি আপনার সাথে কথা বলবে (কোনো সুইচ লাগবে না)'
                  : 'Tap once to start always-on hands-free conversation (no switch needed)'}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-cyan-200 whitespace-nowrap shrink-0">
              {liveState === 'connecting' ? '...' : 'Start Live'}
            </span>
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/12 border border-emerald-400/35 px-3 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.95)]" />
              <span className="text-[11.5px] font-medium text-emerald-100 truncate">
                {isMicMuted
                  ? isBn
                    ? 'মাইক মিউট আছে — কথা বলতে আনমিউট করুন'
                    : 'Mic muted — unmute to talk hands-free'
                  : isSpeaking
                  ? isBn
                    ? `${profile.name} কথা বলছে — আপনি মাঝখানেও কথা বলে থামাতে পারবেন`
                    : `${profile.name} is speaking — just talk anytime to interrupt`
                  : isBn
                  ? 'লাইভ চালু আছে — কোনো সুইচ ছাড়াই সরাসরি কথা বলুন!'
                  : 'Hands-Free Live ON — just speak naturally, no button needed!'}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleLiveMic}
              className="rounded-lg bg-slate-900/75 border border-emerald-400/30 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-200 hover:text-white whitespace-nowrap shrink-0"
            >
              {isMicMuted ? 'Unmute Mic' : 'Mute Mic'}
            </button>
          </div>
        )}

        {/* Row 1: Language Presets (বাংলা + EN, English, বাংলা, हिन्दी, Any...) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-400 pr-1">
            <Globe className="h-3.5 w-3.5 text-indigo-300" />
          </span>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = profile.language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => onSelectLanguage(lang)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                  active
                    ? 'bg-violet-500/28 border border-violet-400/65 text-white shadow-[0_0_14px_-4px_rgba(139,92,246,0.75)]'
                    : 'bg-slate-900/70 border border-indigo-400/15 text-slate-300 hover:text-white hover:border-indigo-400/35'
                }`}
              >
                {lang}
              </button>
            );
          })}

          {profile.language === 'Any...' && (
            <input
              type="text"
              value={profile.customLanguage}
              onChange={(e) => onChangeCustomLanguage(e.target.value)}
              placeholder="Type any language (e.g. Arabic, Japanese, Tamil)..."
              className="flex-1 min-w-[160px] rounded-lg bg-[#080c1f] border border-cyan-400/45 px-2.5 py-1 text-[11.5px] text-white placeholder:text-slate-500 focus:border-cyan-300 focus:outline-none"
            />
          )}
        </div>

        {/* Row 2: 5 Studio Voices (Kore, Puck, Zephyr, Fenrir, Charon) + Auto-Speak Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-indigo-400/12">
          <div className="flex items-center gap-1 flex-wrap">
            {VOICE_OPTIONS.map((v) => {
              const active = profile.voiceName === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVoice(v.id)}
                  title={`${v.label} — ${v.vibe}`}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    active
                      ? 'bg-cyan-500/22 border border-cyan-400/60 text-cyan-100'
                      : 'bg-slate-900/60 border border-indigo-400/12 text-slate-400 hover:text-slate-100 hover:border-indigo-400/30'
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleAutoSpeak}
            aria-pressed={profile.voiceEnabled}
            title="Auto-Speak: automatically speak aloud after every reply"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              profile.voiceEnabled
                ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-200'
                : 'bg-slate-900/75 border-indigo-400/18 text-slate-400 hover:text-slate-200'
            }`}
          >
            {profile.voiceEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>Auto-Speak {profile.voiceEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>

        {/* Row 3: Optional text command bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 pt-1.5 border-t border-indigo-400/12"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              liveState === 'live'
                ? isBn
                  ? 'সরাসরি কথা বলুন, অথবা চাইলে এখানে টাইপও করতে পারেন...'
                  : 'Just speak naturally, or type a message here...'
                : askPlaceholder
            }
            disabled={isThinking}
            className="flex-1 min-w-0 bg-[#080c1f]/90 border border-indigo-400/18 rounded-xl px-3 py-2 text-xs sm:text-[13px] text-slate-100 placeholder:text-slate-400 focus:border-violet-400/65 focus:outline-none"
          />

          <button
            type="submit"
            disabled={isThinking || !inputValue.trim()}
            className="holo-primary-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{sendLabel}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
