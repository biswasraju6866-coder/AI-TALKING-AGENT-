import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  AgentId,
  AgentState,
  AgentUpdateEvent,
  AssistantProfile,
  BriefingMessage,
  IntegrationItem,
  KnowledgeNote,
  SupportedLanguage,
  ToneOfVoice,
  TraitMode,
  VoiceName,
} from '../types';
import { SUPPORTED_LANGUAGES, TONE_OPTIONS, VOICE_OPTIONS } from '../data/defaults';

/* -------------------------------------------------------------------------- */
/* 1. DASHBOARD VIEW — Real-Time Multi-Agent Operations Center                */
/* -------------------------------------------------------------------------- */

interface DashboardViewProps {
  profile: AssistantProfile;
  agents: AgentState[];
  updates: AgentUpdateEvent[];
  history: BriefingMessage[];
  isThinking: boolean;
  isStreamConnected: boolean;
  onSyncNow: () => void;
  onDispatchTask: (prompt: string, agentId: AgentId) => void;
  onOpenAssistant: (agentId: AgentId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  agents,
  updates,
  history,
  isThinking,
  isStreamConnected,
  onSyncNow,
  onDispatchTask,
  onOpenAssistant,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | AgentId>('all');
  const [dispatchAgent, setDispatchAgent] = useState<AgentId>(profile.role);
  const [dispatchText, setDispatchText] = useState('');

  const filteredUpdates = useMemo(() => {
    if (selectedFilter === 'all') return updates;
    return updates.filter((u) => u.agentId === selectedFilter);
  }, [updates, selectedFilter]);

  const totalCompletedToday = agents.reduce((sum, a) => sum + a.tasksCompletedToday, 0);
  const avgProgress = Math.round(
    agents.reduce((sum, a) => sum + a.progress, 0) / Math.max(agents.length, 1)
  );
  const needsReviewCount = agents.filter((a) => a.status === 'needs-review').length;

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchText.trim() || isThinking) return;
    onDispatchTask(dispatchText.trim(), dispatchAgent);
    setDispatchText('');
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Multi-Agent Operations Dashboard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Live workstreams coordinated by {profile.name} ·{' '}
            <span className="text-slate-300">
              {isStreamConnected
                ? profile.streamPaused
                  ? 'Real-time stream paused'
                  : 'Real-time SSE stream active'
                : 'Reconnecting stream...'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onSyncNow}
          className="holo-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isThinking ? 'animate-spin' : ''}`} />
          <span>Pull Live Agent Pulse</span>
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="holo-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Managed AI Agents</div>
          <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
            {agents.length} / 11
          </div>
          <div className="text-xs text-emerald-300 mt-1">All reporting to {profile.name}</div>
        </div>
        <div className="holo-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Tasks Completed Today</div>
          <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
            {totalCompletedToday}
          </div>
          <div className="text-xs text-indigo-300 mt-1">Across 11 Biswaz AI tracks</div>
        </div>
        <div className="holo-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Average Pipeline Progress</div>
          <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
            {avgProgress}%
          </div>
          <div className="text-xs text-cyan-300 mt-1">Updated via live stream</div>
        </div>
        <div className="holo-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Items Awaiting Review</div>
          <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
            {needsReviewCount}
          </div>
          <div className="text-xs text-amber-300 mt-1">
            {needsReviewCount > 0 ? 'Attention requested' : 'All clear'}
          </div>
        </div>
      </div>

      {/* Agent Roster Grid */}
      <section className="holo-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-white">
            Specialist Agent Workstreams
          </h2>
          <span className="text-xs text-slate-400">Click any agent to brief with {profile.name}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-indigo-400/15 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 pr-4">Agent</th>
                <th className="py-2.5 px-4">Current Assignment</th>
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-4 text-right">Progress</th>
                <th className="py-2.5 pl-4 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-400/10 text-sm">
              {agents.map((agent) => (
                <tr
                  key={agent.id}
                  onClick={() => onOpenAssistant(agent.id)}
                  className="hover:bg-indigo-500/10 cursor-pointer transition-colors"
                >
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-white whitespace-nowrap">{agent.name}</div>
                    <div className="text-xs text-slate-400 whitespace-nowrap">{agent.subtitle}</div>
                  </td>
                  <td className="py-3 px-4 max-w-md">
                    <div className="text-slate-200 text-[13px] truncate">{agent.currentTask}</div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">{agent.latestNote}</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-medium ${
                        agent.status === 'needs-review'
                          ? 'text-amber-300'
                          : agent.status === 'completed'
                          ? 'text-emerald-300'
                          : 'text-cyan-300'
                      }`}
                    >
                      {agent.status === 'needs-review'
                        ? 'Needs Review'
                        : agent.status === 'completed'
                        ? 'Completed'
                        : agent.status === 'active'
                        ? 'Active'
                        : 'Working'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2.5">
                      <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full"
                          style={{ width: `${agent.progress}%` }}
                        />
                      </div>
                      <span className="font-mono-tabular text-xs text-slate-200 w-9 text-right">
                        {agent.progress}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pl-4 text-right font-mono-tabular text-xs text-slate-400 whitespace-nowrap">
                    {agent.lastUpdated}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Stream & Task Delegation Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5">
        <section className="holo-card rounded-2xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Real-Time Event Stream
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/80 border border-indigo-400/15 overflow-x-auto">
              <button
                type="button"
                onClick={() => setSelectedFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                  selectedFilter === 'all'
                    ? 'bg-indigo-500/25 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({updates.length})
              </button>
              {agents.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedFilter(a.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                    selectedFilter === a.id
                      ? 'bg-indigo-500/25 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {a.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[340px] overflow-y-auto subtle-scroll pr-1">
            {filteredUpdates.map((evt) => (
              <div
                key={evt.id}
                className="rounded-xl bg-slate-900/50 border border-indigo-400/12 px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-indigo-200">
                    {evt.agentName}
                    {evt.handoffTo ? ` → ${evt.handoffTo}` : ''}
                  </span>
                  <span className="font-mono-tabular text-slate-400">{evt.timestamp}</span>
                </div>
                <div className="text-[13px] font-medium text-white mt-1">{evt.title}</div>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{evt.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Dispatch New Task + Recent Avatar Briefings */}
        <section className="holo-card rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white mb-1">
              Dispatch Command Through {profile.name}
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Assign work directly to any agent; {profile.name} coordinates execution and logs the live update.
            </p>

            <form onSubmit={handleDispatch} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Target Specialist Agent</label>
                <select
                  value={dispatchAgent}
                  onChange={(e) => setDispatchAgent(e.target.value as AgentId)}
                  className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id} className="bg-[#0b1026]">
                      {a.name} — {a.subtitle}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Instruction</label>
                <textarea
                  rows={3}
                  value={dispatchText}
                  onChange={(e) => setDispatchText(e.target.value)}
                  placeholder="Example: Check if Q2 APAC numbers align with Apollo launch budget..."
                  className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isThinking || !dispatchText.trim()}
                className="holo-primary-btn w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isThinking ? 'Coordinating...' : 'Send to Agent Team'}</span>
              </button>
            </form>
          </div>

          <div className="border-t border-indigo-400/15 pt-4">
            <div className="text-xs font-semibold text-slate-300 mb-2">Recent Avatar Briefings</div>
            <div className="space-y-2 max-h-[140px] overflow-y-auto subtle-scroll">
              {history
                .filter((m) => m.role === 'assistant')
                .slice(0, 3)
                .map((m) => (
                  <div key={m.id} className="text-xs text-slate-300 leading-relaxed">
                    <span className="font-mono-tabular text-slate-500 mr-2">{m.timestamp}</span>
                    {m.text}
                  </div>
                ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. KNOWLEDGE VIEW — Shared Context Memory for Ava & Specialist Agents      */
/* -------------------------------------------------------------------------- */

interface KnowledgeViewProps {
  notes: KnowledgeNote[];
  agents: AgentState[];
  onAddNote: (note: Omit<KnowledgeNote, 'id' | 'updatedAt'>) => void;
  onDeleteNote: (id: string) => void;
  onBriefFromNote: (note: KnowledgeNote) => void;
}

export const KnowledgeView: React.FC<KnowledgeViewProps> = ({
  notes,
  agents,
  onAddNote,
  onDeleteNote,
  onBriefFromNote,
}) => {
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Architecture & 3D');
  const [summary, setSummary] = useState('');
  const [assignedAgent, setAssignedAgent] = useState<AgentId>('biswaz-architect');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
    );
  }, [notes, query]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    onAddNote({
      title: title.trim(),
      category: category.trim() || 'General',
      summary: summary.trim(),
      assignedAgents: [assignedAgent],
    });
    setTitle('');
    setSummary('');
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Shared Agent Knowledge Base
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Documents indexed here are automatically referenced during real-time avatar briefings.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search briefs or playbooks..."
            className="w-full rounded-xl bg-[#0d122b] border border-indigo-400/20 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 items-start">
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="holo-card rounded-2xl p-8 text-center text-sm text-slate-400">
              No knowledge notes match your search.
            </div>
          ) : (
            filtered.map((note) => (
              <article key={note.id} className="holo-card rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-400">
                      {note.category} · Updated {note.updatedAt}
                    </div>
                    <h2 className="font-display text-base font-semibold text-white mt-1">
                      {note.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onBriefFromNote(note)}
                      className="rounded-lg bg-indigo-500/20 border border-indigo-400/30 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:text-white hover:border-violet-400 transition-colors whitespace-nowrap"
                    >
                      Ask Avatar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label={`Delete ${note.title}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">{note.summary}</p>
                <div className="mt-3 text-xs text-violet-300/90">
                  Synced with:{' '}
                  {note.assignedAgents
                    .map((id) => agents.find((a) => a.id === id)?.name ?? id)
                    .join(' · ')}
                </div>
              </article>
            ))
          )}
        </div>

        <form onSubmit={handleCreate} className="holo-card rounded-2xl p-5 space-y-3.5">
          <h2 className="font-display text-base font-semibold text-white">Add Workspace Brief</h2>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Q3 Pricing Tier Adjustments"
              className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Lead Agent</label>
              <select
                value={assignedAgent}
                onChange={(e) => setAssignedAgent(e.target.value as AgentId)}
                className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id} className="bg-[#0b1026]">
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Summary / Facts</label>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Key facts, deadlines, or metrics your avatar should know..."
              className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={!title.trim() || !summary.trim()}
            className="holo-primary-btn w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            <span>Add to Agent Memory</span>
          </button>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. INTEGRATIONS VIEW — Connected Tools & Agent Permissions                 */
/* -------------------------------------------------------------------------- */

interface IntegrationsViewProps {
  integrations: IntegrationItem[];
  agents: AgentState[];
  onToggleIntegration: (id: string) => void;
}

export const IntegrationsView: React.FC<IntegrationsViewProps> = ({
  integrations,
  agents,
  onToggleIntegration,
}) => {
  const connectedCount = integrations.filter((i) => i.connected).length;

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Agent Workspace Integrations
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          {connectedCount} of {integrations.length} data channels feeding real-time updates to your
          specialist agents.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((item) => (
          <div key={item.id} className="holo-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">{item.name}</h2>
                  <div className="text-xs text-slate-400 mt-0.5">{item.category}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleIntegration(item.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    item.connected
                      ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                      : 'bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 hover:text-white'
                  }`}
                >
                  {item.connected ? 'Connected' : 'Connect'}
                </button>
              </div>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">{item.description}</p>
            </div>

            <div className="pt-3 border-t border-indigo-400/15 flex items-center justify-between text-xs text-slate-400">
              <span className="truncate pr-2">
                {item.agents
                  .map((id) => agents.find((a) => a.id === id)?.name.split(' ')[0] ?? id)
                  .join(' · ')}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0 font-mono-tabular">
                {item.connected ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                )}
                {item.lastSynced}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. SETTINGS VIEW — Stream Controls, Language & Behavior                    */
/* -------------------------------------------------------------------------- */

interface SettingsViewProps {
  profile: AssistantProfile;
  onUpdateProfile: (partial: Partial<AssistantProfile>) => void;
  onResetDefaults: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  onResetDefaults,
}) => {
  const toggleTrait = (trait: TraitMode) => {
    onUpdateProfile({
      traits: { ...profile.traits, [trait]: !profile.traits[trait] },
    });
  };

  return (
    <div className="w-full max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-6 space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Assistant & Real-Time Stream Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure how {profile.name} streams live updates, speaks briefings, and coordinates agents.
        </p>
      </div>

      <section className="holo-card rounded-2xl p-5 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">Real-Time Updates & Voice</h2>

        <div className="flex items-center justify-between gap-4 py-2 border-b border-indigo-400/12">
          <div>
            <div className="text-sm font-medium text-white">Live Agent SSE Feed</div>
            <div className="text-xs text-slate-400">
              Automatically receive real-time milestones and handoffs from all 11 Biswaz AI agents.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateProfile({ streamPaused: !profile.streamPaused })}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500/20 border border-indigo-400/35 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500/30 whitespace-nowrap"
          >
            {profile.streamPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-300" />
                <span>Resume Live Stream</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-300" />
                <span>Pause Live Stream</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-2 border-b border-indigo-400/12">
          <div>
            <div className="text-sm font-medium text-white">Natural HD Human Voice</div>
            <div className="text-xs text-slate-400">
              Have {profile.name} speak briefings aloud in a warm, natural AI studio voice with live avatar animation.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateProfile({ voiceEnabled: !profile.voiceEnabled })}
            className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap border transition-colors ${
              profile.voiceEnabled
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-slate-900/70 border-indigo-400/20 text-slate-300'
            }`}
          >
            {profile.voiceEnabled ? 'Voice Enabled' : 'Voice Muted'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Language</label>
            <select
              value={profile.language}
              onChange={(e) =>
                onUpdateProfile({ language: e.target.value as SupportedLanguage })
              }
              className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang} value={lang} className="bg-[#0b1026]">
                  {lang}
                </option>
              ))}
            </select>
            {profile.language === 'Any...' && (
              <input
                type="text"
                value={profile.customLanguage}
                onChange={(e) => onUpdateProfile({ customLanguage: e.target.value })}
                placeholder="Type any language..."
                className="mt-2 w-full rounded-xl bg-[#0b1026] border border-cyan-400/40 px-3 py-1.5 text-xs text-white focus:border-cyan-300 focus:outline-none"
              />
            )}
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Studio Voice</label>
            <select
              value={profile.voiceName}
              onChange={(e) => onUpdateProfile({ voiceName: e.target.value as VoiceName })}
              className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#0b1026]">
                  {v.label} — {v.vibe}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Tone of Voice</label>
            <select
              value={profile.tone}
              onChange={(e) => onUpdateProfile({ tone: e.target.value as ToneOfVoice })}
              className="w-full rounded-xl bg-[#0b1026] border border-indigo-400/20 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#0b1026]">
                  {t.label} — {t.description}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="holo-card rounded-2xl p-5 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">Orchestration Modes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['smart', 'adaptive', 'secure'] as TraitMode[]).map((trait) => (
            <button
              key={trait}
              type="button"
              onClick={() => toggleTrait(trait)}
              className={`rounded-xl p-3.5 text-left border transition-colors ${
                profile.traits[trait]
                  ? 'bg-indigo-500/20 border-cyan-400/45 text-white'
                  : 'bg-slate-900/60 border-indigo-400/15 text-slate-400'
              }`}
            >
              <div className="text-xs font-semibold uppercase tracking-wider">{trait}</div>
              <div className="text-xs text-slate-400 mt-1">
                {trait === 'smart'
                  ? 'Deep cross-agent synthesis'
                  : trait === 'adaptive'
                  ? 'Matches live tone & language'
                  : 'Strict workspace privacy guard'}
              </div>
            </button>
          ))}
        </div>

        <div className="pt-3 border-t border-indigo-400/15 flex justify-end">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Assistant Defaults</span>
          </button>
        </div>
      </section>
    </div>
  );
};
