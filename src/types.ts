export type AgentId =
  | 'biswaz-architect'
  | 'biswaz-meta-ads'
  | 'biswaz-social-auto'
  | 'content-research'
  | 'google-flow-video'
  | 'gmb-seo-ranking'
  | 'sketchup-ai'
  | 'sketchup-automation'
  | 'voice-typing-ai'
  | 'website-dev-ai'
  | 'youtube-automation';

export type ToneOfVoice = 'professional' | 'friendly' | 'formal';

export type TraitMode = 'smart' | 'adaptive' | 'secure';

export type NavTab = 'dashboard' | 'knowledge' | 'assistant' | 'integrations' | 'settings';

export type SupportedLanguage = 'বাংলা + EN' | 'English' | 'বাংলা' | 'हिन्दी' | 'Any...';

export type VoiceName = 'Kore' | 'Puck' | 'Zephyr' | 'Fenrir' | 'Charon';

export type AgentStatus = 'active' | 'working' | 'completed' | 'needs-review';

export interface AgentState {
  id: AgentId;
  name: string;
  folderName: string;
  subtitle: string;
  category: 'Architecture & 3D' | 'Marketing & SEO' | 'Video & Content' | 'Dev & Productivity';
  currentTask: string;
  status: AgentStatus;
  progress: number;
  tasksCompletedToday: number;
  lastUpdated: string;
  latestNote: string;
}

export interface AgentUpdateEvent {
  id: string;
  agentId: AgentId;
  agentName: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'success' | 'attention';
  handoffTo?: string;
}

export interface AssistantProfile {
  name: string;
  role: AgentId;
  language: SupportedLanguage;
  customLanguage: string;
  voiceName: VoiceName;
  tone: ToneOfVoice;
  traits: Record<TraitMode, boolean>;
  voiceEnabled: boolean;
  streamPaused: boolean;
}

export interface KnowledgeNote {
  id: string;
  title: string;
  category: string;
  summary: string;
  updatedAt: string;
  assignedAgents: AgentId[];
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  lastSynced: string;
  agents: AgentId[];
}

export interface BriefingMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  agentId?: AgentId;
  actionItems?: string[];
}
