import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckSquare,
  Clapperboard,
  Code2,
  Cog,
  FileSearch,
  FileText,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Pencil,
  PieChart,
  Radio,
  Share2,
  Smile,
  X,
  Youtube,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CAPABILITIES_LIST,
  SUPPORTED_LANGUAGES,
  TASK_EXAMPLES,
  TONE_OPTIONS,
  getUiCopy,
} from '../data/defaults';
import type { LiveConnectionState } from '../lib/liveVoiceClient';
import type {
  AgentId,
  AgentState,
  AgentUpdateEvent,
  AssistantProfile,
  BriefingMessage,
  SupportedLanguage,
  ToneOfVoice,
  TraitMode,
} from '../types';
import { HolographicAvatarStage } from './HolographicAvatarStage';

interface AssistantViewProps {
  profile: AssistantProfile;
  agents: AgentState[];
  updates: AgentUpdateEvent[];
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
  onSelectAgent: (agentId: AgentId, triggerBriefing?: boolean) => void;
  onSelectTone: (tone: ToneOfVoice) => void;
  onToggleTrait: (trait: TraitMode) => void;
  onToggleAutoSpeak: () => void;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onChangeCustomLanguage: (customLang: string) => void;
  onSelectVoice: (voice: AssistantProfile['voiceName']) => void;
  onToggleLiveMic: () => void;
  onWakeLive: () => void;
  onSyncNow: () => void;
  onAskAvatar: (prompt: string, focusAgentId?: AgentId) => void;
  onSaveProfile: (updates: {
    name: string;
    role: AgentId;
    language: SupportedLanguage;
  }) => void;
}

const AGENT_ICONS: Record<AgentId, React.ComponentType<{ className?: string }>> = {
  'biswaz-architect': Building2,
  'biswaz-meta-ads': Megaphone,
  'biswaz-social-auto': Share2,
  'content-research': FileSearch,
  'google-flow-video': Clapperboard,
  'gmb-seo-ranking': MapPin,
  'sketchup-ai': Box,
  'sketchup-automation': Cog,
  'voice-typing-ai': Mic,
  'website-dev-ai': Code2,
  'youtube-automation': Youtube,
};

const CAPABILITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'summarize-reports': FileText,
  'schedule-meetings': Calendar,
  'analyze-data': PieChart,
  'draft-emails': Mail,
  'track-tasks': CheckSquare,
};

export const AssistantView: React.FC<AssistantViewProps> = ({
  profile,
  agents,
  updates,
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
  onSelectAgent,
  onSelectTone,
  onToggleTrait,
  onToggleAutoSpeak,
  onSelectLanguage,
  onChangeCustomLanguage,
  onSelectVoice,
  onToggleLiveMic,
  onWakeLive,
  onSyncNow,
  onAskAvatar,
  onSaveProfile,
}) => {
  const copy = getUiCopy(profile.language);

  const [rightPanelTab, setRightPanelTab] = useState<'live' | 'capabilities'>('live');
  const [showExamplesModal, setShowExamplesModal] = useState(false);

  const [draftName, setDraftName] = useState(profile.name);
  const [draftRole, setDraftRole] = useState<AgentId>(profile.role);
  const [draftLanguage, setDraftLanguage] = useState<SupportedLanguage>(profile.language);

  useEffect(() => {
    setDraftName(profile.name);
    setDraftRole(profile.role);
    setDraftLanguage(profile.language);
  }, [profile.name, profile.role, profile.language]);

  const activeAgent = agents.find((a) => a.id === profile.role) ?? agents[0];

  const handleSavePersonalization = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: draftName.trim() || 'Ava',
      role: draftRole,
      language: draftLanguage,
    });
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-4 flex flex-col gap-5">
      {/* Main 3-Column Holographic Manager Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[294px_minmax(0,1fr)_296px] xl:grid-cols-[312px_minmax(0,1fr)_312px] gap-5 items-start">
        {/* LEFT COLUMN: Title + ALL 11 AI AGENTS + TONE OF VOICE */}
        <div className="flex flex-col gap-4 order-2 lg:order-1">
          <div className="px-1">
            <h1 className="font-display text-[30px] sm:text-[34px] font-semibold leading-[1.12] tracking-[-0.02em] text-white [text-wrap:balance]">
              {copy.heroTitleTop}
              <span className="block text-[#937cff]">{copy.heroTitleAccent}</span>
            </h1>
            <p className="mt-2.5 text-[13px] leading-relaxed text-slate-300/80 max-w-[29ch]">
              {copy.heroSubtitle}
            </p>
          </div>

          {/* ALL 11 BISWAZ AI AGENTS PANEL */}
          <section className="holo-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2.5 px-0.5">
              <h2 className="text-[11px] font-semibold tracking-[0.12em] text-slate-300/80 uppercase">
                {copy.personaHeading}
              </h2>
              <span className="font-mono-tabular text-[11px] text-cyan-300/85">
                {agents.length} Connected
              </span>
            </div>

            <div className="flex flex-col gap-1.5 max-h-[306px] overflow-y-auto subtle-scroll pr-1">
              {agents.map((agent) => {
                const Icon = AGENT_ICONS[agent.id] ?? Building2;
                const isSelected = profile.role === agent.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => onSelectAgent(agent.id, true)}
                    className={`group w-full text-left rounded-xl px-2.5 py-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                      isSelected
                        ? 'holo-row-active'
                        : 'border border-transparent hover:bg-indigo-500/10 hover:border-indigo-400/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          isSelected
                            ? 'bg-violet-500/25 text-violet-200'
                            : 'bg-slate-800/75 text-slate-300 group-hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[12.5px] font-semibold text-white truncate">
                            {agent.name}
                          </span>
                          <span className="font-mono-tabular text-[10px] text-cyan-300/85 shrink-0">
                            {agent.progress}%
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
                          {agent.subtitle} ·{' '}
                          <span
                            className={
                              agent.status === 'needs-review'
                                ? 'text-amber-300'
                                : agent.status === 'completed'
                                ? 'text-emerald-300'
                                : 'text-indigo-200/75'
                            }
                          >
                            {agent.status === 'needs-review'
                              ? 'Review'
                              : agent.status === 'completed'
                              ? 'Done'
                              : 'Working'}
                          </span>
                        </p>
                      </div>

                      {isSelected && (
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-indigo-300/70 bg-indigo-500/25 text-indigo-100">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800/85">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          agent.status === 'needs-review'
                            ? 'bg-amber-400/90'
                            : agent.status === 'completed'
                            ? 'bg-emerald-400/90'
                            : 'bg-gradient-to-r from-violet-500 to-cyan-400'
                        }`}
                        style={{ width: `${agent.progress}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* TONE OF VOICE PANEL */}
          <section className="holo-card rounded-2xl p-4">
            <h2 className="text-[11px] font-semibold tracking-[0.12em] text-slate-300/80 uppercase mb-2.5 px-0.5">
              {copy.toneHeading}
            </h2>

            <div className="flex flex-col gap-1.5">
              {TONE_OPTIONS.map((tone) => {
                const isSelected = profile.tone === tone.id;
                const ToneIcon =
                  tone.id === 'professional'
                    ? MessageSquare
                    : tone.id === 'friendly'
                    ? Smile
                    : Briefcase;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => onSelectTone(tone.id)}
                    className={`group w-full text-left flex items-center gap-3 rounded-xl px-3 py-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                      isSelected
                        ? 'holo-row-active'
                        : 'border border-transparent hover:bg-indigo-500/10 hover:border-indigo-400/20'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? 'bg-violet-500/25 text-indigo-100'
                          : 'bg-slate-800/75 text-slate-300 group-hover:text-white'
                      }`}
                    >
                      <ToneIcon className="h-3.5 w-3.5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-semibold text-white truncate">
                        {copy.isBn ? tone.labelBn : tone.label}
                      </div>
                      <div className="text-[10.5px] text-slate-400 truncate">
                        {copy.isBn ? tone.descriptionBn : tone.description}
                      </div>
                    </div>

                    {isSelected && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-indigo-300/70 bg-indigo-500/25 text-indigo-100">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* CENTER COLUMN: Lifelike Animated Holographic 3D Avatar Stage */}
        <div className="flex flex-col items-center justify-center order-1 lg:order-2 lg:pt-1">
          <HolographicAvatarStage
            profile={profile}
            activeAgent={activeAgent}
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
            askPlaceholder={copy.askPlaceholder}
            sendLabel={copy.sendLabel}
            onToggleTrait={onToggleTrait}
            onToggleAutoSpeak={onToggleAutoSpeak}
            onSelectLanguage={onSelectLanguage}
            onChangeCustomLanguage={onChangeCustomLanguage}
            onSelectVoice={onSelectVoice}
            onToggleLiveMic={onToggleLiveMic}
            onWakeLive={onWakeLive}
            onSyncNow={onSyncNow}
            onAskAvatar={(prompt) => onAskAvatar(prompt)}
          />
        </div>

        {/* RIGHT COLUMN: LIVE AGENT UPDATES / CAPABILITIES + TASK EXAMPLES */}
        <div className="flex flex-col gap-4 order-3 lg:pt-3">
          <section className="holo-card rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/80 border border-indigo-400/15 w-full">
                <button
                  type="button"
                  onClick={() => setRightPanelTab('live')}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                    rightPanelTab === 'live'
                      ? 'bg-indigo-500/25 text-white border border-indigo-400/35'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Radio
                    className={`h-3 w-3 shrink-0 ${
                      isStreamConnected && !profile.streamPaused
                        ? 'text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>{copy.liveFeedHeading}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('capabilities')}
                  className={`flex-1 rounded-lg py-1.5 px-2 text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                    rightPanelTab === 'capabilities'
                      ? 'bg-indigo-500/25 text-white border border-indigo-400/35'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {copy.capabilitiesHeading}
                </button>
              </div>
            </div>

            {rightPanelTab === 'live' ? (
              <div className="flex flex-col gap-2 max-h-[272px] overflow-y-auto subtle-scroll pr-0.5">
                <AnimatePresence initial={false}>
                  {updates.slice(0, 8).map((evt) => (
                    <motion.button
                      key={evt.id}
                      type="button"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      onClick={() =>
                        onAskAvatar(
                          `Brief me naturally on the update from ${evt.agentName}: "${evt.title}" (${evt.detail})`,
                          evt.agentId
                        )
                      }
                      className="w-full text-left rounded-xl bg-slate-900/55 border border-indigo-400/15 hover:border-indigo-400/45 hover:bg-indigo-950/50 px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span
                          className={`font-semibold truncate ${
                            evt.severity === 'attention'
                              ? 'text-amber-300'
                              : evt.severity === 'success'
                              ? 'text-emerald-300'
                              : 'text-cyan-300'
                          }`}
                        >
                          {evt.agentName}
                        </span>
                        <span className="font-mono-tabular text-slate-400 shrink-0">
                          {evt.timestamp}
                        </span>
                      </div>
                      <div className="text-[12px] font-medium text-white mt-0.5 leading-snug">
                        {evt.title}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {evt.detail}
                      </p>
                      {evt.handoffTo && (
                        <div className="mt-1 text-[10px] text-violet-300/90">
                          Handoff → {evt.handoffTo}
                        </div>
                      )}
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {CAPABILITIES_LIST.map((cap) => {
                  const Icon = CAPABILITY_ICONS[cap.id] ?? FileText;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => onAskAvatar(cap.prompt, cap.agentId)}
                      className="group w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-indigo-500/12 border border-transparent hover:border-indigo-400/25 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800/80 text-cyan-300/90 group-hover:bg-violet-500/25 group-hover:text-white transition-colors">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-[13px] font-medium text-slate-200 group-hover:text-white truncate">
                        {copy.isBn ? cap.labelBn : cap.label}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    onAskAvatar(
                      'Give me a complete natural briefing on all 11 of my Biswaz AI agents and highlight any approvals waiting for me.'
                    )
                  }
                  className="group w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-indigo-500/12 border border-transparent hover:border-indigo-400/25 transition-all"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800/80 text-indigo-300">
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[13px] font-medium text-indigo-300 group-hover:text-white">
                    {copy.isBn ? 'সব ১১টি এজেন্ট একসাথে চেক করুন...' : 'Full 11-agent sync...'}
                  </span>
                </button>
              </div>
            )}
          </section>

          {/* Bottom-Right Card: TASK EXAMPLES */}
          <section className="holo-card rounded-2xl p-4">
            <h2 className="text-[11px] font-semibold tracking-[0.12em] text-slate-300/80 uppercase mb-3 px-0.5">
              {copy.examplesHeading}
            </h2>

            <div className="flex flex-col gap-2.5">
              {TASK_EXAMPLES.slice(0, 3).map((example) => (
                <button
                  key={example.id}
                  type="button"
                  onClick={() =>
                    onAskAvatar(copy.isBn ? example.textBn : example.text, example.agentId)
                  }
                  className="w-full text-left rounded-xl bg-slate-900/50 border border-indigo-400/20 hover:border-violet-400/55 hover:bg-indigo-950/45 px-3.5 py-3 text-[12.5px] leading-snug text-slate-200 hover:text-white transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                >
                  {copy.isBn ? example.textBn : example.text}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowExamplesModal(true)}
              className="mt-3.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-violet-300 hover:text-violet-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded px-1"
            >
              <span>{copy.moreExamples}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </section>
        </div>
      </div>

      {/* BOTTOM FLOATING DOCK: PERSONALIZE YOUR MANAGER */}
      <form
        onSubmit={handleSavePersonalization}
        className="holo-card rounded-2xl px-5 py-4 max-w-[920px] w-full mx-auto"
      >
        <div className="text-[11px] font-semibold tracking-[0.12em] text-slate-300/85 uppercase mb-3">
          {copy.personalizeHeading}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1.35fr_1.1fr_auto] gap-3 items-end">
          <div>
            <label
              htmlFor="assistant-name-input"
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              {copy.nameLabel}
            </label>
            <div className="relative">
              <input
                id="assistant-name-input"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={24}
                className="w-full rounded-xl bg-[#0b1026]/90 border border-indigo-400/20 px-3.5 py-2.5 pr-9 text-[13px] text-white placeholder:text-slate-500 focus:border-violet-400/70 focus:outline-none transition-colors"
              />
              <Pencil className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>

          <div>
            <label
              htmlFor="assistant-role-select"
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              {copy.roleLabel}
            </label>
            <select
              id="assistant-role-select"
              value={draftRole}
              onChange={(e) => setDraftRole(e.target.value as AgentId)}
              className="w-full rounded-xl bg-[#0b1026]/90 border border-indigo-400/20 px-3.5 py-2.5 text-[13px] text-white focus:border-violet-400/70 focus:outline-none transition-colors"
            >
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id} className="bg-[#0b1026] text-white">
                  {agent.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="assistant-language-select"
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              {copy.languageLabel}
            </label>
            <select
              id="assistant-language-select"
              value={draftLanguage}
              onChange={(e) => setDraftLanguage(e.target.value as SupportedLanguage)}
              className="w-full rounded-xl bg-[#0b1026]/90 border border-indigo-400/20 px-3.5 py-2.5 text-[13px] text-white focus:border-violet-400/70 focus:outline-none transition-colors"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang} value={lang} className="bg-[#0b1026] text-white">
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="holo-primary-btn h-[42px] rounded-xl px-6 text-[13px] font-semibold text-white transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
          >
            {copy.saveChanges}
          </button>
        </div>
      </form>

      {/* Modal: View More Task Examples */}
      <AnimatePresence>
        {showExamplesModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
            onClick={() => setShowExamplesModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="holo-card rounded-2xl w-full max-w-xl p-6"
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    {copy.isBn ? '১১টি এজেন্টের কাজের নির্দেশাবলী' : '11-Agent Manager Commands'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {copy.isBn
                      ? 'যেকোনো নির্দেশে ক্লিক করলে আপনার এআই ম্যানেজার সংশ্লিষ্ট এজেন্টের সাথে সমন্বয় করে কথা বলে জানাবে।'
                      : 'Select any command to dispatch your AI Manager across your 11 agents.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExamplesModal(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 max-h-[60vh] overflow-y-auto subtle-scroll pr-1">
                {TASK_EXAMPLES.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setShowExamplesModal(false);
                      onAskAvatar(copy.isBn ? ex.textBn : ex.text, ex.agentId);
                    }}
                    className="w-full text-left rounded-xl bg-slate-900/60 border border-indigo-400/18 hover:border-violet-400/55 hover:bg-indigo-950/50 px-4 py-3 transition-colors"
                  >
                    <div className="text-[11px] text-violet-300/90 font-medium">
                      {ex.category} ·{' '}
                      <span className="text-slate-400">
                        {agents.find((a) => a.id === ex.agentId)?.name}
                      </span>
                    </div>
                    <div className="text-[13px] text-slate-100 mt-0.5">
                      {copy.isBn ? ex.textBn : ex.text}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
