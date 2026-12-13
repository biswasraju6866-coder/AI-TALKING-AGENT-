import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Blocks,
  LayoutDashboard,
  Settings,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AssistantView } from './components/AssistantView';
import {
  DashboardView,
  IntegrationsView,
  KnowledgeView,
  SettingsView,
} from './components/SecondaryViews';
import {
  DEFAULT_PROFILE,
  INITIAL_AGENTS,
  INITIAL_INTEGRATIONS,
  INITIAL_KNOWLEDGE,
  SUPPORTED_LANGUAGES,
  VOICE_OPTIONS,
  getUiCopy,
} from './data/defaults';
import {
  LiveVoiceClient,
  type LiveConnectionState,
  type LiveSessionConfig,
} from './lib/liveVoiceClient';
import type {
  AgentId,
  AgentState,
  AgentUpdateEvent,
  AssistantProfile,
  BriefingMessage,
  IntegrationItem,
  KnowledgeNote,
  NavTab,
  SupportedLanguage,
  ToneOfVoice,
  TraitMode,
  VoiceName,
} from './types';

const STORAGE_KEYS = {
  profile: 'ava_biswaz_manager_profile_v3',
  knowledge: 'ava_biswaz_manager_knowledge_v2',
  integrations: 'ava_biswaz_manager_integrations_v2',
};

const VALID_AGENT_IDS = new Set<AgentId>(INITIAL_AGENTS.map((a) => a.id));
const VALID_LANGUAGES = new Set<SupportedLanguage>(SUPPORTED_LANGUAGES);
const VALID_VOICES = new Set<VoiceName>(VOICE_OPTIONS.map((v) => v.id));

function loadProfile(): AssistantProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.profile);
    if (!raw) return DEFAULT_PROFILE;
    const merged = { ...DEFAULT_PROFILE, ...JSON.parse(raw) } as AssistantProfile;
    if (!VALID_AGENT_IDS.has(merged.role)) merged.role = DEFAULT_PROFILE.role;
    if (!VALID_LANGUAGES.has(merged.language)) merged.language = DEFAULT_PROFILE.language;
    if (!VALID_VOICES.has(merged.voiceName)) merged.voiceName = DEFAULT_PROFILE.voiceName;
    if (typeof merged.customLanguage !== 'string') merged.customLanguage = '';
    return merged;
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function buildInitialGreeting(profile: AssistantProfile): BriefingMessage {
  const isBn = profile.language === 'বাংলা' || profile.language === 'বাংলা + EN';
  const isHi = profile.language === 'हिन्दी';
  return {
    id: 'msg-welcome',
    role: 'assistant',
    timestamp: new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    agentId: profile.role,
    text: isBn
      ? `হ্যালো! আমি ${profile.name}, আপনার ১১টি এআই এজেন্টের ম্যানেজার। লাইভ ভয়েস অন হলেই কোনো সুইচ ছাড়াই সরাসরি আমার সাথে কথা বলতে পারবেন!`
      : isHi
      ? `नमस्ते! मैं ${profile.name} हूँ, आपके सभी 11 एआई एजेंट्स की मैनेजर। लाइव वॉइस ऑन होते ही बिना किसी बटन के सीधे बात करें!`
      : `Hey! I'm ${profile.name}, your AI Manager for all 11 Biswaz AI agents. Once Live Voice wakes up, just talk to me naturally—no button pressing needed!`,
    actionItems: isBn
      ? ['সব ১১টি এজেন্টের কাজের সারসংক্ষেপ দাও', 'Meta Ads আর YouTube Automation চেক করো']
      : isHi
      ? ['सभी 11 एजेंट्स का लाइव अपडेट दो', 'Meta Ads और YouTube का स्टेटस बताओ']
      : ['Brief me on all 11 AI agents', 'Check SketchUp & YouTube approvals'],
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('assistant');
  const [profile, setProfile] = useState<AssistantProfile>(() => loadProfile());
  const [knowledgeNotes, setKnowledgeNotes] = useState<KnowledgeNote[]>(() =>
    loadArray(STORAGE_KEYS.knowledge, INITIAL_KNOWLEDGE)
  );
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(() =>
    loadArray(STORAGE_KEYS.integrations, INITIAL_INTEGRATIONS)
  );

  const [agents, setAgents] = useState<AgentState[]>(INITIAL_AGENTS);
  const [updates, setUpdates] = useState<AgentUpdateEvent[]>([]);
  const [isStreamConnected, setIsStreamConnected] = useState(false);

  const [history, setHistory] = useState<BriefingMessage[]>(() => [
    buildInitialGreeting(loadProfile()),
  ]);
  const [liveState, setLiveState] = useState<LiveConnectionState>('idle');
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveTranscriptText, setLiveTranscriptText] = useState('');
  const [userHeardText, setUserHeardText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const audioLevelRef = useRef<number>(0);
  const micLevelRef = useRef<number>(0);
  const liveClientRef = useRef<LiveVoiceClient | null>(null);
  const liveOutputBufferRef = useRef<string>('');
  const liveInputBufferRef = useRef<string>('');
  const wakeAttemptedRef = useRef(false);

  const profileRef = useRef(profile);
  profileRef.current = profile;
  const knowledgeRef = useRef(knowledgeNotes);
  knowledgeRef.current = knowledgeNotes;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const buildLiveConfig = useCallback(
    (overrides?: Partial<LiveSessionConfig>): LiveSessionConfig => {
      const p = profileRef.current;
      return {
        voiceName: overrides?.voiceName ?? p.voiceName,
        language: overrides?.language ?? p.language,
        customLanguage: overrides?.customLanguage ?? p.customLanguage,
        tone: overrides?.tone ?? p.tone,
        assistantName: overrides?.assistantName ?? p.name,
        activePersonaId: overrides?.activePersonaId ?? p.role,
        knowledgeNotes: knowledgeRef.current,
        greet: overrides?.greet ?? true,
      };
    },
    []
  );

  // Initialize continuous full-duplex Gemini 4 Live Voice client once
  useEffect(() => {
    const client = new LiveVoiceClient({
      onStateChange: (nextState) => {
        setLiveState(nextState);
      },
      onSpeakingChange: (speaking) => {
        setIsSpeaking(speaking);
        if (speaking) {
          setIsThinking(false);
        }
      },
      onInputTranscript: (chunk) => {
        liveInputBufferRef.current = (liveInputBufferRef.current + chunk).trimStart();
        setUserHeardText(liveInputBufferRef.current);
      },
      onOutputTranscript: (chunk) => {
        liveOutputBufferRef.current = (liveOutputBufferRef.current + chunk).trimStart();
        setLiveTranscriptText(liveOutputBufferRef.current);
      },
      onTurnComplete: () => {
        const finalOut = liveOutputBufferRef.current.trim();
        const finalIn = liveInputBufferRef.current.trim();
        if (finalIn) {
          setHistory((prev) =>
            [
              {
                id: `usr-live-${Date.now()}`,
                role: 'user' as const,
                text: finalIn,
                timestamp: new Date().toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                }),
                agentId: profileRef.current.role,
              },
              ...prev,
            ].slice(0, 24)
          );
        }
        if (finalOut) {
          setHistory((prev) =>
            [
              {
                id: `ava-live-${Date.now()}`,
                role: 'assistant' as const,
                text: finalOut,
                timestamp: new Date().toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                }),
                agentId: profileRef.current.role,
              },
              ...prev,
            ].slice(0, 24)
          );
        }
        liveOutputBufferRef.current = '';
        liveInputBufferRef.current = '';
        setLiveTranscriptText('');
      },
      onAudioLevel: (lvl) => {
        audioLevelRef.current = lvl;
      },
      onMicLevel: (lvl) => {
        micLevelRef.current = lvl;
      },
      onError: (msg) => {
        setErrorMessage(msg);
        showToast(msg);
      },
    });

    liveClientRef.current = client;

    // Try auto-starting hands-free Live Voice immediately if voiceEnabled is true!
    if (profileRef.current.voiceEnabled) {
      void client.connect(buildLiveConfig({ greet: true }));
    }

    return () => {
      client.disconnect();
      liveClientRef.current = null;
    };
  }, [buildLiveConfig, showToast]);

  // If browser blocked auto-start before first gesture, automatically wake hands-free Live Voice on the VERY FIRST click/tap anywhere!
  useEffect(() => {
    if (liveState !== 'needs-gesture' || !profile.voiceEnabled) return;

    const wakeOnFirstTouch = () => {
      if (wakeAttemptedRef.current) return;
      wakeAttemptedRef.current = true;
      setErrorMessage(null);
      const client = liveClientRef.current;
      if (client && !client.connected) {
        void client.connect(buildLiveConfig({ greet: true })).then((ok) => {
          if (!ok) wakeAttemptedRef.current = false;
        });
      }
    };

    window.addEventListener('pointerdown', wakeOnFirstTouch, { once: true });
    return () => {
      window.removeEventListener('pointerdown', wakeOnFirstTouch);
    };
  }, [liveState, profile.voiceEnabled, buildLiveConfig]);

  // Persist user preferences & workspace state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.knowledge, JSON.stringify(knowledgeNotes));
    } catch {
      // Ignore quota errors
    }
  }, [knowledgeNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.integrations, JSON.stringify(integrations));
    } catch {
      // Ignore quota errors
    }
  }, [integrations]);

  // Real-time Server-Sent Events stream from Express backend for all 11 Biswaz AI agents
  useEffect(() => {
    const es = new EventSource('/api/agents/stream');

    es.onopen = () => setIsStreamConnected(true);

    es.addEventListener('snapshot', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data) as {
          agents: AgentState[];
          updates: AgentUpdateEvent[];
        };
        if (Array.isArray(data.agents)) setAgents(data.agents);
        if (Array.isArray(data.updates)) setUpdates(data.updates);
        setIsStreamConnected(true);
      } catch {
        // Ignore malformed frame
      }
    });

    es.addEventListener('update', (e: MessageEvent) => {
      if (profileRef.current.streamPaused) return;
      try {
        const data = JSON.parse(e.data) as {
          event: AgentUpdateEvent;
          agents: AgentState[];
        };
        if (Array.isArray(data.agents)) setAgents(data.agents);
        if (data.event) {
          setUpdates((prev) => {
            if (prev.some((item) => item.id === data.event.id)) return prev;
            return [data.event, ...prev].slice(0, 40);
          });
        }
      } catch {
        // Ignore malformed frame
      }
    });

    es.onerror = () => setIsStreamConnected(false);

    return () => es.close();
  }, []);

  const handleWakeLive = useCallback(() => {
    setErrorMessage(null);
    setIsMicMuted(false);
    setProfile((prev) => ({ ...prev, voiceEnabled: true }));
    const client = liveClientRef.current;
    if (client) {
      client.setMicMuted(false);
      void client.connect(buildLiveConfig({ greet: true }));
    }
  }, [buildLiveConfig]);

  const handleToggleLiveMic = useCallback(() => {
    const client = liveClientRef.current;
    if (!client) return;
    if (!client.connected) {
      handleWakeLive();
      return;
    }
    setIsMicMuted((prev) => {
      const next = !prev;
      client.setMicMuted(next);
      showToast(next ? 'Microphone muted' : 'Hands-free listening resumed');
      return next;
    });
  }, [handleWakeLive, showToast]);

  // Send a prompt/command — if Live Voice is connected, send straight into Gemini 4 Live so Ava answers in live streaming speech!
  const askAvatar = useCallback(
    async (prompt: string, focusAgentId?: AgentId) => {
      const current = profileRef.current;
      const targetRole = focusAgentId ?? current.role;
      setErrorMessage(null);

      const client = liveClientRef.current;
      if (client && client.connected) {
        setUserHeardText(prompt);
        setIsThinking(true);
        client.updateContext(buildLiveConfig({ activePersonaId: targetRole }));
        client.sendText(prompt);
        return;
      }

      // If Live Voice isn't connected yet and Auto-Speak is enabled, connect Live Voice right on this gesture and ask!
      if (client && current.voiceEnabled) {
        setUserHeardText(prompt);
        setIsThinking(true);
        const ok = await client.connect(
          buildLiveConfig({ activePersonaId: targetRole, greet: false })
        );
        if (ok) {
          client.sendText(prompt);
          return;
        }
      }

      // Fallback text-only briefing when Auto-Speak is turned Off
      setIsThinking(true);
      const userMsg: BriefingMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        text: prompt,
        timestamp: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
        agentId: targetRole,
      };
      setHistory((prev) => [userMsg, ...prev].slice(0, 24));

      try {
        const res = await fetch('/api/avatar/briefing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            activePersonaId: targetRole,
            tone: current.tone,
            language: current.language,
            customLanguage: current.customLanguage,
            assistantName: current.name,
            traits: current.traits,
            knowledgeNotes,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Unable to reach AI Manager service.');

        if (Array.isArray(data.agents)) setAgents(data.agents);
        if (data.liveEvent) {
          setUpdates((prev) => {
            if (prev.some((item) => item.id === data.liveEvent.id)) return prev;
            return [data.liveEvent, ...prev].slice(0, 40);
          });
        }

        const assistantMsg: BriefingMessage = {
          id: `ava-${Date.now()}`,
          role: 'assistant',
          text: data.speech || 'Agent coordination completed.',
          timestamp: new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }),
          agentId: data.delegatedAgentId ?? targetRole,
          actionItems: Array.isArray(data.actionItems) ? data.actionItems : [],
        };
        setHistory((prev) => [assistantMsg, ...prev].slice(0, 24));
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Something went wrong while syncing with agents.'
        );
      } finally {
        setIsThinking(false);
      }
    },
    [buildLiveConfig, knowledgeNotes]
  );

  const handleSyncNow = useCallback(async () => {
    try {
      const res = await fetch('/api/agents/sync', { method: 'POST' });
      const data = await res.json();
      if (data.agents) setAgents(data.agents);
      if (data.event) {
        setUpdates((prev) => {
          if (prev.some((item) => item.id === data.event.id)) return prev;
          return [data.event, ...prev].slice(0, 40);
        });
        showToast(`${data.event.agentName}: ${data.event.title}`);
        if (liveClientRef.current?.connected) {
          liveClientRef.current.updateContext(buildLiveConfig());
        }
      }
    } catch {
      showToast('Live sync check failed — retrying stream...');
    }
  }, [buildLiveConfig, showToast]);

  const handleSelectAgent = useCallback(
    (agentId: AgentId, triggerBriefing = false) => {
      setProfile((prev) => ({ ...prev, role: agentId }));
      if (triggerBriefing) {
        const target = agents.find((a) => a.id === agentId);
        if (target) {
          void askAvatar(
            `Give me a quick, natural live status update on ${target.name} (${target.currentTask}, ${target.progress}% done, latest note: ${target.latestNote}).`,
            agentId
          );
        }
      }
    },
    [agents, askAvatar]
  );

  const handleSelectTone = useCallback(
    (tone: ToneOfVoice) => {
      setProfile((prev) => ({ ...prev, tone }));
      showToast(`Tone set to ${tone.charAt(0).toUpperCase() + tone.slice(1)}`);
      if (liveClientRef.current?.connected) {
        liveClientRef.current.updateContext(buildLiveConfig({ tone }));
      }
    },
    [buildLiveConfig, showToast]
  );

  const handleToggleTrait = useCallback((trait: TraitMode) => {
    setProfile((prev) => ({
      ...prev,
      traits: { ...prev.traits, [trait]: !prev.traits[trait] },
    }));
  }, []);

  const handleSelectLanguage = useCallback(
    (language: SupportedLanguage) => {
      setProfile((prev) => {
        const next = { ...prev, language };
        if (prev.language !== language && language !== 'Any...') {
          setHistory((h) => [buildInitialGreeting(next), ...h].slice(0, 24));
        }
        return next;
      });
      if (liveClientRef.current?.connected) {
        liveClientRef.current.updateContext(buildLiveConfig({ language }));
      }
      showToast(
        language === 'Any...'
          ? 'Type any language name in the box below'
          : `Language switched to ${language}`
      );
    },
    [buildLiveConfig, showToast]
  );

  const handleChangeCustomLanguage = useCallback(
    (customLanguage: string) => {
      setProfile((prev) => ({ ...prev, customLanguage }));
      if (liveClientRef.current?.connected && customLanguage.trim()) {
        liveClientRef.current.updateContext(
          buildLiveConfig({ language: 'Any...', customLanguage })
        );
      }
    },
    [buildLiveConfig]
  );

  const handleSelectVoice = useCallback(
    (voiceName: VoiceName) => {
      setProfile((prev) => ({ ...prev, voiceName }));
      showToast(`Switching live voice to ${voiceName}...`);
      const client = liveClientRef.current;
      if (client && (client.connected || profileRef.current.voiceEnabled)) {
        void client.connect(buildLiveConfig({ voiceName, greet: true }));
      }
    },
    [buildLiveConfig, showToast]
  );

  const handleToggleAutoSpeak = useCallback(() => {
    setProfile((prev) => {
      const nextEnabled = !prev.voiceEnabled;
      const client = liveClientRef.current;
      if (!nextEnabled) {
        client?.disconnect();
        showToast('Live Voice turned Off');
      } else {
        showToast('Starting always-on Live Voice...');
        if (client) {
          void client.connect(buildLiveConfig({ greet: true }));
        }
      }
      return { ...prev, voiceEnabled: nextEnabled };
    });
  }, [buildLiveConfig, showToast]);

  const handleSaveProfile = useCallback(
    (updatesObj: { name: string; role: AgentId; language: SupportedLanguage }) => {
      setProfile((prev) => {
        const next = { ...prev, ...updatesObj };
        const copy = getUiCopy(next.language);
        showToast(copy.savedToast);
        if (liveClientRef.current?.connected) {
          liveClientRef.current.updateContext(
            buildLiveConfig({
              assistantName: next.name,
              activePersonaId: next.role,
              language: next.language,
            })
          );
        }
        return next;
      });
    },
    [buildLiveConfig, showToast]
  );

  const latestBriefing =
    history.find((m) => m.role === 'assistant') ?? buildInitialGreeting(profile);

  const copy = getUiCopy(profile.language);

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: copy.nav.dashboard, icon: LayoutDashboard },
    { id: 'knowledge', label: copy.nav.knowledge, icon: BookOpen },
    { id: 'assistant', label: copy.nav.assistant, icon: Sparkles },
    { id: 'integrations', label: copy.nav.integrations, icon: Blocks },
    { id: 'settings', label: copy.nav.settings, icon: Settings },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-[#070916] text-slate-100 overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 50% at 50% 24%, rgba(45, 74, 180, 0.24), transparent 72%), radial-gradient(ellipse 46% 36% at 15% 18%, rgba(109, 64, 255, 0.14), transparent 68%), radial-gradient(ellipse 44% 38% at 86% 76%, rgba(34, 139, 230, 0.12), transparent 68%)',
        }}
      />

      <main className="relative z-10 flex-1 flex flex-col justify-center pb-22">
        {activeTab === 'assistant' && (
          <AssistantView
            profile={profile}
            agents={agents}
            updates={updates}
            latestBriefing={latestBriefing}
            liveTranscriptText={liveTranscriptText}
            userHeardText={userHeardText}
            liveState={liveState}
            isMicMuted={isMicMuted}
            isThinking={isThinking}
            isSpeaking={isSpeaking}
            audioLevelRef={audioLevelRef}
            micLevelRef={micLevelRef}
            isStreamConnected={isStreamConnected}
            errorMessage={errorMessage}
            onSelectAgent={handleSelectAgent}
            onSelectTone={handleSelectTone}
            onToggleTrait={handleToggleTrait}
            onToggleAutoSpeak={handleToggleAutoSpeak}
            onSelectLanguage={handleSelectLanguage}
            onChangeCustomLanguage={handleChangeCustomLanguage}
            onSelectVoice={handleSelectVoice}
            onToggleLiveMic={handleToggleLiveMic}
            onWakeLive={handleWakeLive}
            onSyncNow={handleSyncNow}
            onAskAvatar={askAvatar}
            onSaveProfile={handleSaveProfile}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            profile={profile}
            agents={agents}
            updates={updates}
            history={history}
            isThinking={isThinking}
            isStreamConnected={isStreamConnected}
            onSyncNow={handleSyncNow}
            onDispatchTask={(prompt, agentId) => {
              void askAvatar(prompt, agentId);
              showToast('Command dispatched through ' + profile.name);
            }}
            onOpenAssistant={(agentId) => {
              handleSelectAgent(agentId, true);
              setActiveTab('assistant');
            }}
          />
        )}

        {activeTab === 'knowledge' && (
          <KnowledgeView
            notes={knowledgeNotes}
            agents={agents}
            onAddNote={(newNote) => {
              setKnowledgeNotes((prev) => [
                {
                  ...newNote,
                  id: `kb-${Date.now()}`,
                  updatedAt: 'Just now',
                },
                ...prev,
              ]);
              showToast('Added to shared agent memory');
            }}
            onDeleteNote={(id) => {
              setKnowledgeNotes((prev) => prev.filter((n) => n.id !== id));
              showToast('Knowledge brief removed');
            }}
            onBriefFromNote={(note) => {
              setActiveTab('assistant');
              void askAvatar(
                `Using our knowledge note "${note.title}" (${note.summary}), brief me naturally on how the assigned agents should act on it today.`,
                note.assignedAgents[0]
              );
            }}
          />
        )}

        {activeTab === 'integrations' && (
          <IntegrationsView
            integrations={integrations}
            agents={agents}
            onToggleIntegration={(id) => {
              setIntegrations((prev) =>
                prev.map((item) =>
                  item.id === id
                    ? {
                        ...item,
                        connected: !item.connected,
                        lastSynced: !item.connected ? 'Just now' : 'Disconnected',
                      }
                    : item
                )
              );
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            profile={profile}
            onUpdateProfile={(partial) => {
              setProfile((prev) => ({ ...prev, ...partial }));
              if (partial.voiceName && liveClientRef.current?.connected) {
                void liveClientRef.current.connect(
                  buildLiveConfig({ voiceName: partial.voiceName, greet: true })
                );
              } else if (liveClientRef.current?.connected) {
                liveClientRef.current.updateContext(buildLiveConfig(partial));
              }
              showToast('Settings updated');
            }}
            onResetDefaults={() => {
              liveClientRef.current?.disconnect();
              setProfile(DEFAULT_PROFILE);
              setKnowledgeNotes(INITIAL_KNOWLEDGE);
              setIntegrations(INITIAL_INTEGRATIONS);
              setHistory([buildInitialGreeting(DEFAULT_PROFILE)]);
              showToast('Manager reset to defaults');
            }}
          />
        )}
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#121a3d]/95 border border-violet-400/45 px-4 py-2 text-xs font-medium text-indigo-100 shadow-[0_12px_32px_rgba(3,6,20,0.9)] max-w-[90vw] truncate"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <nav
        aria-label="Primary workspace navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-indigo-400/15 bg-[#090d1f]/92 backdrop-blur-xl"
      >
        <div className="max-w-[780px] mx-auto px-3 py-2 flex items-center justify-between sm:justify-center gap-1 sm:gap-4">
          {navItems.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 sm:px-5 py-2.5 text-xs sm:text-[13px] font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                  isActive
                    ? 'bg-indigo-500/18 border border-violet-400/55 text-cyan-200 shadow-[0_0_20px_-6px_rgba(124,92,255,0.65)]'
                    : 'border border-transparent text-slate-400 hover:text-slate-100 hover:bg-indigo-500/10'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-violet-300' : 'text-slate-500'
                  }`}
                />
                <span className="hidden xs:inline sm:inline">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
