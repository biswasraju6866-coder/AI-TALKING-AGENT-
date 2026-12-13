import type {
  AgentId,
  AgentState,
  AssistantProfile,
  IntegrationItem,
  KnowledgeNote,
  SupportedLanguage,
  ToneOfVoice,
} from '../types';

export const DEFAULT_PROFILE: AssistantProfile = {
  name: 'Ava',
  role: 'biswaz-architect',
  language: 'বাংলা + EN',
  customLanguage: '',
  voiceName: 'Kore',
  tone: 'friendly',
  traits: {
    smart: true,
    adaptive: true,
    secure: true,
  },
  voiceEnabled: true,
  streamPaused: false,
};

export const INITIAL_AGENTS: AgentState[] = [
  {
    id: 'biswaz-architect',
    name: 'Biswaz AI Architect Studio',
    folderName: 'BISWAZ AI ARCHITECT STUDIO',
    subtitle: '3D elevation & floor plans',
    category: 'Architecture & 3D',
    currentTask: 'Generating modern marble facade renders for client villa',
    status: 'active',
    progress: 92,
    tasksCompletedToday: 8,
    lastUpdated: 'Just now',
    latestNote: '4K daylight exterior render approved; interior lighting pass queued.',
  },
  {
    id: 'biswaz-meta-ads',
    name: 'Biswaz Meta Ads Agent',
    folderName: 'BISWAZ META ADS AGENT',
    subtitle: 'Paid ads & ROAS scaling',
    category: 'Marketing & SEO',
    currentTask: 'Optimizing Meta lead-gen ad sets & creative split tests',
    status: 'working',
    progress: 81,
    tasksCompletedToday: 11,
    lastUpdated: 'Just now',
    latestNote: 'Cost per lead dropped 18% on Carousel Variant B; scaling budget.',
  },
  {
    id: 'biswaz-social-auto',
    name: 'Biswaz Social Media Auto',
    folderName: 'BISWAZ_SOCIAL_MEDIA_AUTOMATION',
    subtitle: 'Multi-platform scheduling',
    category: 'Marketing & SEO',
    currentTask: 'Scheduling Reels, Instagram carousels & Facebook posts',
    status: 'completed',
    progress: 100,
    tasksCompletedToday: 14,
    lastUpdated: 'Just now',
    latestNote: 'All 7 daily posts scheduled across Instagram, Facebook & LinkedIn.',
  },
  {
    id: 'content-research',
    name: 'Content Research & Scripts',
    folderName: 'CONTENT RESEARCH AND SCRIPT PROMPT W...',
    subtitle: 'Hooks, research & prompts',
    category: 'Video & Content',
    currentTask: 'Researching trending architecture & AI reel scripts',
    status: 'working',
    progress: 76,
    tasksCompletedToday: 9,
    lastUpdated: 'Just now',
    latestNote: '3 high-retention hooks drafted and sent to Google Flow Video Generator.',
  },
  {
    id: 'google-flow-video',
    name: 'Google Flow Video Generator',
    folderName: 'GOOGLE FLOW VIDEO GENERATOR',
    subtitle: 'Cinematic AI video clips',
    category: 'Video & Content',
    currentTask: 'Rendering 60s showroom walkthrough video scenes',
    status: 'working',
    progress: 68,
    tasksCompletedToday: 5,
    lastUpdated: 'Just now',
    latestNote: 'Scene 4 of 6 finished rendering; syncing soundtrack for YouTube.',
  },
  {
    id: 'gmb-seo-ranking',
    name: 'Google My Business SEO',
    folderName: 'GOOGLE MY BUSINESS SEO RANKING',
    subtitle: 'Local map rank & reviews',
    category: 'Marketing & SEO',
    currentTask: 'Boosting local pack keywords & geo-tagged updates',
    status: 'active',
    progress: 89,
    tasksCompletedToday: 7,
    lastUpdated: 'Just now',
    latestNote: 'Local map ranking jumped to #2 for top showroom search terms.',
  },
  {
    id: 'sketchup-ai',
    name: 'SketchUp AI',
    folderName: 'SKETCHUP AI',
    subtitle: 'AI texture & 3D styling',
    category: 'Architecture & 3D',
    currentTask: 'Applying photorealistic Italian marble textures to 3D hall',
    status: 'working',
    progress: 84,
    tasksCompletedToday: 6,
    lastUpdated: 'Just now',
    latestNote: 'Lobby lighting presets synced directly with Biswaz AI Architect Studio.',
  },
  {
    id: 'sketchup-automation',
    name: 'SketchUp Automation',
    folderName: 'SKETCHUP AUTOMATION',
    subtitle: 'Batch CAD & scene exports',
    category: 'Architecture & 3D',
    currentTask: 'Batch exporting 12 camera angles & material cut-lists',
    status: 'needs-review',
    progress: 72,
    tasksCompletedToday: 10,
    lastUpdated: 'Just now',
    latestNote: '2 elevation sheets ready for your quick visual sign-off.',
  },
  {
    id: 'voice-typing-ai',
    name: 'Voice Typing AI',
    folderName: 'VOICE TYPING AI',
    subtitle: 'Live Bengali/EN dictation',
    category: 'Dev & Productivity',
    currentTask: 'Transcribing live client notes & voice commands',
    status: 'active',
    progress: 96,
    tasksCompletedToday: 19,
    lastUpdated: 'Just now',
    latestNote: 'Bengali + English mixed dictation running with 99.1% clarity.',
  },
  {
    id: 'website-dev-ai',
    name: 'Website Design & Dev AI',
    folderName: 'WEBSITE DESIGN AND DEVELOPER AI',
    subtitle: 'Landing pages & UI builds',
    category: 'Dev & Productivity',
    currentTask: 'Building interactive marble showcase landing page',
    status: 'working',
    progress: 88,
    tasksCompletedToday: 7,
    lastUpdated: 'Just now',
    latestNote: 'Responsive product gallery deployed to staging; Lighthouse at 98.',
  },
  {
    id: 'youtube-automation',
    name: 'YouTube Automation',
    folderName: 'YOUTUBE AUTOMATION',
    subtitle: 'Titles, thumbnails & uploads',
    category: 'Video & Content',
    currentTask: 'Packaging thumbnail A/B test & SEO tags for next upload',
    status: 'needs-review',
    progress: 64,
    tasksCompletedToday: 4,
    lastUpdated: 'Just now',
    latestNote: 'Waiting on final video export from Google Flow Video Generator.',
  },
];

export const TONE_OPTIONS: Array<{
  id: ToneOfVoice;
  label: string;
  labelBn: string;
  description: string;
  descriptionBn: string;
}> = [
  {
    id: 'professional',
    label: 'Professional',
    labelBn: 'পেশাদার',
    description: 'Clear and concise',
    descriptionBn: 'স্পষ্ট ও সংক্ষিপ্ত',
  },
  {
    id: 'friendly',
    label: 'Friendly',
    labelBn: 'বন্ধুত্বপূর্ণ',
    description: 'Warm and helpful',
    descriptionBn: 'আন্তরিক ও সহায়ক',
  },
  {
    id: 'formal',
    label: 'Formal',
    labelBn: 'আনুষ্ঠানিক',
    description: 'Polished and refined',
    descriptionBn: 'মার্জিত ও সুশৃঙ্খল',
  },
];

export const CAPABILITIES_LIST: Array<{
  id: string;
  label: string;
  labelBn: string;
  prompt: string;
  agentId: AgentId;
}> = [
  {
    id: 'summarize-reports',
    label: 'Brief All 11 Agents',
    labelBn: 'সব ১১টি এজেন্টের রিপোর্ট',
    prompt:
      'Give me a warm, quick manager briefing on what all 11 of my AI agents are working on right now and what needs my attention first.',
    agentId: 'biswaz-architect',
  },
  {
    id: 'schedule-meetings',
    label: 'Sync Video & YouTube',
    labelBn: 'ভিডিও ও ইউটিউব সিঙ্ক',
    prompt:
      'Check how Content Research, Google Flow Video Generator, and YouTube Automation are progressing on our next video publish.',
    agentId: 'youtube-automation',
  },
  {
    id: 'analyze-data',
    label: 'Meta Ads & GMB SEO',
    labelBn: 'মেটা অ্যাডস ও জিএমবি এসইও',
    prompt:
      'Ask Biswaz Meta Ads Agent and Google My Business SEO Ranking to give me today’s lead performance and local ranking updates.',
    agentId: 'biswaz-meta-ads',
  },
  {
    id: 'draft-emails',
    label: 'SketchUp & Architect',
    labelBn: 'স্কেচআপ ও আর্কিটেক্ট সিঙ্ক',
    prompt:
      'Check with Biswaz AI Architect Studio, SketchUp AI, and SketchUp Automation on our 3D renders and what needs my review.',
    agentId: 'sketchup-automation',
  },
  {
    id: 'track-tasks',
    label: 'Web Dev & Social Auto',
    labelBn: 'ওয়েব ডেভ ও সোশ্যাল অটো',
    prompt:
      'Update me on Website Design & Developer AI staging progress, Voice Typing AI, and Biswaz Social Media Automation.',
    agentId: 'website-dev-ai',
  },
];

export const TASK_EXAMPLES: Array<{
  id: string;
  text: string;
  textBn: string;
  agentId: AgentId;
  category: string;
}> = [
  {
    id: 'ex-all-11',
    text: 'Brief me on all 11 AI agents and urgent approvals',
    textBn: 'আমার সব ১১টি এজেন্টের বর্তমান কাজের আপডেট দাও',
    agentId: 'biswaz-architect',
    category: 'Manager Briefing',
  },
  {
    id: 'ex-meta-seo',
    text: 'Check Meta Ads ROAS and Google My Business SEO rank',
    textBn: 'মেটা অ্যাডস এবং জিএমবি এসইও র‍্যাংকিংয়ের খবর জানাও',
    agentId: 'biswaz-meta-ads',
    category: 'Marketing & SEO',
  },
  {
    id: 'ex-video-pipe',
    text: 'Sync Content Research, Flow Video, and YouTube upload',
    textBn: 'কনটেন্ট রিসার্চ, ফ্লো ভিডিও ও ইউটিউব অটোমেশন চেক করো',
    agentId: 'google-flow-video',
    category: 'Video Pipeline',
  },
  {
    id: 'ex-sketchup',
    text: 'Review SketchUp AI renders and Architect Studio files',
    textBn: 'স্কেচআপ এআই ও আর্কিটেক্ট স্টুডিওর ৩ডি রেন্ডার চেক করো',
    agentId: 'sketchup-ai',
    category: 'Architecture & 3D',
  },
  {
    id: 'ex-website',
    text: 'Check Website Design & Developer AI launch checklist',
    textBn: 'ওয়েবসাইট ডিজাইন ও ডেভেলপার এআই-এর অগ্রগতি বলো',
    agentId: 'website-dev-ai',
    category: 'Web Development',
  },
  {
    id: 'ex-social',
    text: 'Verify today’s Social Media Automation posting queue',
    textBn: 'আজকের সোশ্যাল মিডিয়া অটোমেশন পোস্টের তালিকা চেক করো',
    agentId: 'biswaz-social-auto',
    category: 'Social Media',
  },
  {
    id: 'ex-voice',
    text: 'Summarize latest client notes from Voice Typing AI',
    textBn: 'ভয়েস টাইপিং এআই-এর সর্বশেষ নোটগুলো সংক্ষেপে বলো',
    agentId: 'voice-typing-ai',
    category: 'Productivity',
  },
];

export const INITIAL_KNOWLEDGE: KnowledgeNote[] = [
  {
    id: 'kb-1',
    title: 'Biswaz Architecture & Marble Showroom Brand Guide',
    category: 'Architecture & 3D',
    summary:
      'Showcase ultra-luxury Italian marble veining, warm architectural sunlight, and photorealistic SketchUp walkthroughs across all client deliverables.',
    updatedAt: 'Today, 10:15',
    assignedAgents: ['biswaz-architect', 'sketchup-ai', 'sketchup-automation'],
  },
  {
    id: 'kb-2',
    title: 'Meta Ads & Local GMB Lead Funnel Targets',
    category: 'Marketing & SEO',
    summary:
      'Target CPL under ₹85 on Meta Lead Forms, publish 3 geo-tagged GMB updates weekly, and reply to every 5-star review within 2 hours.',
    updatedAt: 'Today, 11:05',
    assignedAgents: ['biswaz-meta-ads', 'gmb-seo-ranking', 'biswaz-social-auto'],
  },
  {
    id: 'kb-3',
    title: 'YouTube & Google Flow Video Production Workflow',
    category: 'Video & Content',
    summary:
      'Content Research writes viral Bengali/English scripts -> Google Flow renders 4K cinematic scenes -> YouTube Automation packages thumbnail A/B tests.',
    updatedAt: 'Yesterday',
    assignedAgents: ['content-research', 'google-flow-video', 'youtube-automation'],
  },
  {
    id: 'kb-4',
    title: 'Website Launch & Voice Dictation Standards',
    category: 'Dev & Productivity',
    summary:
      'Maintain 95+ Lighthouse mobile speed on Website Design & Dev AI builds and sync bilingual voice briefs directly from Voice Typing AI.',
    updatedAt: '2 days ago',
    assignedAgents: ['website-dev-ai', 'voice-typing-ai'],
  },
];

export const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'int-local-ai',
    name: 'Local D:\\AI Agent Hub',
    category: 'Agent Directory',
    description: 'Links all 11 local Biswaz AI project folders into one live manager dashboard.',
    connected: true,
    lastSynced: 'Live',
    agents: [
      'biswaz-architect',
      'biswaz-meta-ads',
      'biswaz-social-auto',
      'content-research',
      'google-flow-video',
    ],
  },
  {
    id: 'int-meta',
    name: 'Meta Ads & Social Suite',
    category: 'Paid & Organic',
    description: 'Streams live ROAS, CPL, and automated Instagram/Facebook post schedules.',
    connected: true,
    lastSynced: '1m ago',
    agents: ['biswaz-meta-ads', 'biswaz-social-auto'],
  },
  {
    id: 'int-google-biz',
    name: 'Google Business & YouTube',
    category: 'SEO & Video',
    description: 'Syncs local map rankings, review alerts, Google Flow renders, and YouTube uploads.',
    connected: true,
    lastSynced: '2m ago',
    agents: ['gmb-seo-ranking', 'google-flow-video', 'youtube-automation'],
  },
  {
    id: 'int-sketchup',
    name: 'SketchUp Pro Bridge',
    category: '3D & Architecture',
    description: 'Connects SketchUp AI, SketchUp Automation, and Biswaz AI Architect Studio.',
    connected: true,
    lastSynced: '3m ago',
    agents: ['biswaz-architect', 'sketchup-ai', 'sketchup-automation'],
  },
  {
    id: 'int-web',
    name: 'Vercel & GitHub Deploy',
    category: 'Web Development',
    description: 'Tracks live website deployments and staging previews from Website Dev AI.',
    connected: true,
    lastSynced: '5m ago',
    agents: ['website-dev-ai'],
  },
  {
    id: 'int-voice',
    name: 'Voice Typing & Script Sync',
    category: 'Productivity',
    description: 'Routes live Bengali/English voice dictation straight into Content Research prompts.',
    connected: true,
    lastSynced: 'Just now',
    agents: ['voice-typing-ai', 'content-research'],
  },
];

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  'বাংলা + EN',
  'English',
  'বাংলা',
  'हिन्दी',
  'Any...',
];

export const VOICE_OPTIONS: Array<{
  id: 'Kore' | 'Puck' | 'Zephyr' | 'Fenrir' | 'Charon';
  label: string;
  vibe: string;
}> = [
  { id: 'Kore', label: 'Kore', vibe: 'Warm & Expressive' },
  { id: 'Puck', label: 'Puck', vibe: 'Lively & Bright' },
  { id: 'Zephyr', label: 'Zephyr', vibe: 'Calm & Smooth' },
  { id: 'Fenrir', label: 'Fenrir', vibe: 'Deep & Bold' },
  { id: 'Charon', label: 'Charon', vibe: 'Steady & Crisp' },
];

export function resolveEffectiveLanguage(language: SupportedLanguage, customLanguage: string): string {
  if (language === 'Any...') {
    return customLanguage.trim() || 'English';
  }
  if (language === 'বাংলা + EN') {
    return 'natural Bengali mixed with English terms (বাংলা + English bilingual conversational style)';
  }
  if (language === 'বাংলা') {
    return 'natural fluent Bengali (বাংলা)';
  }
  if (language === 'हिन्दी') {
    return 'natural fluent Hindi (हिन्दी)';
  }
  return 'natural English';
}

export function getUiCopy(language: SupportedLanguage) {
  const isBn = language === 'বাংলা' || language === 'বাংলা + EN';
  return {
    isBn,
    heroTitleTop: isBn ? 'আপনার এআই ম্যানেজার,' : 'Your AI Manager,',
    heroTitleAccent: isBn ? 'সব ১১টি এজেন্টের।' : 'All 11 Agents.',
    heroSubtitle: isBn
      ? 'আপনার D:\\AI-এর সব ১১টি এআই এজেন্টের রিয়েল-টাইম কাজের আপডেট, কোঅর্ডিনেশন ও ভয়েস ব্রিফিং এক জায়গায়।'
      : 'Real-time supervision, voice briefings, and live coordination across all 11 of your AI agents.',
    personaHeading: isBn ? 'আমার ১১টি এআই এজেন্ট' : 'MY 11 AI AGENTS',
    toneHeading: isBn ? 'কথা বলার ধরন' : 'TONE OF VOICE',
    capabilitiesHeading: isBn ? 'ম্যানেজার অ্যাকশন' : 'CAPABILITIES',
    liveFeedHeading: isBn ? 'রিয়েল-টাইম আপডেট' : 'LIVE UPDATES',
    examplesHeading: isBn ? 'দ্রুত নির্দেশ দিন' : 'TASK EXAMPLES',
    moreExamples: isBn ? 'আরও উদাহরণ দেখুন' : 'View more examples',
    personalizeHeading: isBn ? 'আপনার ম্যানেজার কাস্টমাইজ করুন' : 'PERSONALIZE YOUR MANAGER',
    nameLabel: isBn ? 'ম্যানেজারের নাম' : 'Manager Name',
    roleLabel: isBn ? 'ফোকাস এজেন্ট' : 'Focus Agent',
    languageLabel: isBn ? 'ভাষা' : 'Language',
    saveChanges: isBn ? 'পরিবর্তন সেভ করুন' : 'Save Changes',
    savedToast: isBn ? 'ম্যানেজার প্রোফাইল সেভ হয়েছে' : 'Manager profile saved',
    askPlaceholder: isBn
      ? 'টাইপ করুন বা Talk চেপে বাংলা/ইংরেজিতে প্রশ্ন করুন...'
      : 'Type or press Talk to ask in any language...',
    sendLabel: isBn ? 'পাঠান' : 'Send',
    talkLabel: isBn ? 'Talk' : 'Talk',
    nav: {
      dashboard: isBn ? 'ড্যাশবোর্ড' : 'Dashboard',
      knowledge: isBn ? 'নলেজ' : 'Knowledge',
      assistant: isBn ? 'ম্যানেজার' : 'Manager',
      integrations: isBn ? 'ইন্টিগ্রেশন' : 'Integrations',
      settings: isBn ? 'সেটিংস' : 'Settings',
    },
  };
}
