import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Modality, Type, type LiveServerMessage } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import type { AgentId, AgentState, AgentUpdateEvent } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '12mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Dedicated module-scope v1beta client for Gemini Live API (BidiGenerateContent) & Gemini 3.8 TTS
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});
const liveAi = ttsAi;

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

// Live in-memory workspace state for all 11 Biswaz AI Agents (D:\AI)
const agents: Record<AgentId, AgentState> = {
  'biswaz-architect': {
    id: 'biswaz-architect',
    name: 'Biswaz AI Architect Studio',
    folderName: 'BISWAZ AI ARCHITECT STUDIO',
    subtitle: '3D elevation & floor plans',
    category: 'Architecture & 3D',
    currentTask: 'Generating modern marble facade renders for client villa',
    status: 'active',
    progress: 92,
    tasksCompletedToday: 8,
    lastUpdated: nowTimeLabel(),
    latestNote: '4K daylight exterior render approved; interior lighting pass queued.',
  },
  'biswaz-meta-ads': {
    id: 'biswaz-meta-ads',
    name: 'Biswaz Meta Ads Agent',
    folderName: 'BISWAZ META ADS AGENT',
    subtitle: 'Paid ads & ROAS scaling',
    category: 'Marketing & SEO',
    currentTask: 'Optimizing Meta lead-gen ad sets & creative split tests',
    status: 'working',
    progress: 81,
    tasksCompletedToday: 11,
    lastUpdated: nowTimeLabel(),
    latestNote: 'Cost per lead dropped 18% on Carousel Variant B; scaling winning audience.',
  },
  'biswaz-social-auto': {
    id: 'biswaz-social-auto',
    name: 'Biswaz Social Media Auto',
    folderName: 'BISWAZ_SOCIAL_MEDIA_AUTOMATION',
    subtitle: 'Multi-platform scheduling',
    category: 'Marketing & SEO',
    currentTask: 'Scheduling Reels, Instagram carousels & Facebook posts',
    status: 'completed',
    progress: 100,
    tasksCompletedToday: 14,
    lastUpdated: nowTimeLabel(),
    latestNote: 'All 7 daily posts scheduled across Instagram, Facebook & LinkedIn.',
  },
  'content-research': {
    id: 'content-research',
    name: 'Content Research & Scripts',
    folderName: 'CONTENT RESEARCH AND SCRIPT PROMPT W...',
    subtitle: 'Hooks, research & prompts',
    category: 'Video & Content',
    currentTask: 'Researching trending architecture & AI reel scripts',
    status: 'working',
    progress: 76,
    tasksCompletedToday: 9,
    lastUpdated: nowTimeLabel(),
    latestNote: '3 high-retention hooks drafted and sent to Google Flow Video Generator.',
  },
  'google-flow-video': {
    id: 'google-flow-video',
    name: 'Google Flow Video Generator',
    folderName: 'GOOGLE FLOW VIDEO GENERATOR',
    subtitle: 'Cinematic AI video clips',
    category: 'Video & Content',
    currentTask: 'Rendering 60s showroom walkthrough video scenes',
    status: 'working',
    progress: 68,
    tasksCompletedToday: 5,
    lastUpdated: nowTimeLabel(),
    latestNote: 'Scene 4 of 6 finished rendering; syncing soundtrack for YouTube.',
  },
  'gmb-seo-ranking': {
    id: 'gmb-seo-ranking',
    name: 'Google My Business SEO',
    folderName: 'GOOGLE MY BUSINESS SEO RANKING',
    subtitle: 'Local map rank & reviews',
    category: 'Marketing & SEO',
    currentTask: 'Boosting local pack keywords & geo-tagged updates',
    status: 'active',
    progress: 89,
    tasksCompletedToday: 7,
    lastUpdated: nowTimeLabel(),
    latestNote: 'Local map ranking jumped to #2 for top showroom search terms.',
  },
  'sketchup-ai': {
    id: 'sketchup-ai',
    name: 'SketchUp AI',
    folderName: 'SKETCHUP AI',
    subtitle: 'AI texture & 3D styling',
    category: 'Architecture & 3D',
    currentTask: 'Applying photorealistic Italian marble textures to 3D hall',
    status: 'working',
    progress: 84,
    tasksCompletedToday: 6,
    lastUpdated: nowTimeLabel(),
    latestNote: 'Lobby lighting presets synced directly with Biswaz AI Architect Studio.',
  },
  'sketchup-automation': {
    id: 'sketchup-automation',
    name: 'SketchUp Automation',
    folderName: 'SKETCHUP AUTOMATION',
    subtitle: 'Batch CAD & scene exports',
    category: 'Architecture & 3D',
    currentTask: 'Batch exporting 12 camera angles & material cut-lists',
    status: 'needs-review',
    progress: 72,
    tasksCompletedToday: 10,
    lastUpdated: nowTimeLabel(),
    latestNote: '2 elevation sheets ready for your quick visual sign-off.',
  },
  'voice-typing-ai': {
    id: 'voice-typing-ai',
    name: 'Voice Typing AI',
    folderName: 'VOICE TYPING AI',
    subtitle: 'Live Bengali/EN dictation',
    category: 'Dev & Productivity',
    currentTask: 'Transcribing live client notes & voice commands',
    status: 'active',
    progress: 96,
    tasksCompletedToday: 19,
    lastUpdated: nowTimeLabel(),
    latestNote: 'Bengali + English mixed dictation running with 99.1% clarity.',
  },
  'website-dev-ai': {
    id: 'website-dev-ai',
    name: 'Website Design & Dev AI',
    folderName: 'WEBSITE DESIGN AND DEVELOPER AI',
    subtitle: 'Landing pages & UI builds',
    category: 'Dev & Productivity',
    currentTask: 'Building interactive marble showcase landing page',
    status: 'working',
    progress: 88,
    tasksCompletedToday: 7,
    lastUpdated: nowTimeLabel(),
    latestNote: 'Responsive product gallery deployed to staging; Lighthouse at 98.',
  },
  'youtube-automation': {
    id: 'youtube-automation',
    name: 'YouTube Automation',
    folderName: 'YOUTUBE AUTOMATION',
    subtitle: 'Titles, thumbnails & uploads',
    category: 'Video & Content',
    currentTask: 'Packaging thumbnail A/B test & SEO tags for next upload',
    status: 'needs-review',
    progress: 64,
    tasksCompletedToday: 4,
    lastUpdated: nowTimeLabel(),
    latestNote: 'Waiting on final video export from Google Flow Video Generator.',
  },
};

const recentUpdates: AgentUpdateEvent[] = [
  {
    id: 'evt-init-1',
    agentId: 'content-research',
    agentName: 'Content Research & Scripts',
    title: '3 Viral Reel Scripts Sent to Flow Video',
    detail: 'Completed hook research and handed prompt packs directly to Google Flow Video Generator.',
    timestamp: nowTimeLabel(),
    severity: 'success',
    handoffTo: 'Google Flow Video Generator',
  },
  {
    id: 'evt-init-2',
    agentId: 'biswaz-meta-ads',
    agentName: 'Biswaz Meta Ads Agent',
    title: 'Lead Cost Dropped 18% on Variant B',
    detail: 'Shifted ad spend toward highest-converting marble showroom carousel campaign.',
    timestamp: nowTimeLabel(),
    severity: 'success',
    handoffTo: 'Biswaz Social Media Auto',
  },
  {
    id: 'evt-init-3',
    agentId: 'sketchup-automation',
    agentName: 'SketchUp Automation',
    title: '2 Elevation Sheets Awaiting Approval',
    detail: 'Batch export finished for 12 angles; flagging 2 front-facade renders for your review.',
    timestamp: nowTimeLabel(),
    severity: 'attention',
    handoffTo: 'Biswaz AI Architect Studio',
  },
  {
    id: 'evt-init-4',
    agentId: 'gmb-seo-ranking',
    agentName: 'Google My Business SEO',
    title: 'Local Map Pack Jumped to #2',
    detail: 'Geo-tagged photos and updated service keywords lifted Google Maps visibility.',
    timestamp: nowTimeLabel(),
    severity: 'info',
  },
  {
    id: 'evt-init-5',
    agentId: 'website-dev-ai',
    agentName: 'Website Design & Dev AI',
    title: 'Staging Showcase Passed 98 Speed Score',
    detail: 'Interactive catalog & WhatsApp quote drawer are live on staging preview.',
    timestamp: nowTimeLabel(),
    severity: 'success',
  },
];

const scriptedPulsePool: Array<{
  agentId: AgentId;
  title: string;
  detail: string;
  task: string;
  severity: 'info' | 'success' | 'attention';
  status: AgentState['status'];
  handoffTo?: string;
}> = [
  {
    agentId: 'google-flow-video',
    title: 'Scene 5 Cinematic Clip Rendered',
    detail: '4K marble showroom pan finished cleanly and passed to YouTube Automation for assembly.',
    task: 'Rendering final intro transition clip',
    severity: 'success',
    status: 'working',
    handoffTo: 'YouTube Automation',
  },
  {
    agentId: 'youtube-automation',
    title: 'Thumbnail A/B Variants Ready',
    detail: 'Generated 2 high-CTR thumbnail options and localized Bengali + English descriptions.',
    task: 'Awaiting your final upload confirmation',
    severity: 'attention',
    status: 'needs-review',
  },
  {
    agentId: 'biswaz-architect',
    title: 'Interior Daylight Pass Completed',
    detail: 'Synced realistic travertine & Italian marble reflections from SketchUp AI.',
    task: 'Preparing final client walkthrough deck',
    severity: 'success',
    status: 'completed',
    handoffTo: 'Website Design & Dev AI',
  },
  {
    agentId: 'sketchup-ai',
    title: 'New 3D Material Shader Applied',
    detail: 'Upgraded staircase stone texture and forwarded updated SKP file to SketchUp Automation.',
    task: 'Refining outdoor courtyard lighting',
    severity: 'info',
    status: 'working',
    handoffTo: 'SketchUp Automation',
  },
  {
    agentId: 'biswaz-social-auto',
    title: 'Evening Reel Published Automatically',
    detail: 'Posted showroom transformation reel to Instagram & Facebook with tracked CTA link.',
    task: 'Monitoring first-hour engagement spike',
    severity: 'success',
    status: 'completed',
  },
  {
    agentId: 'voice-typing-ai',
    title: 'Voice Brief Converted to Tasks',
    detail: 'Transcribed your latest Bengali voice note and pushed 3 clean action prompts.',
    task: 'Listening for next live dictation brief',
    severity: 'info',
    status: 'active',
    handoffTo: 'Content Research & Scripts',
  },
  {
    agentId: 'biswaz-meta-ads',
    title: 'New High-Intent Leads Captured',
    detail: '14 new qualified leads synced from Meta Lead Form with 4.6x projected ROAS.',
    task: 'Monitoring afternoon ad frequency & CTR',
    severity: 'success',
    status: 'active',
  },
  {
    agentId: 'gmb-seo-ranking',
    title: '5-Star Review Replies Drafted',
    detail: 'Prepared natural keyword-rich responses for 4 new Google Maps customer reviews.',
    task: 'Publishing weekly showroom photo update',
    severity: 'info',
    status: 'working',
  },
  {
    agentId: 'website-dev-ai',
    title: 'New Architect Portfolio Section Live',
    detail: 'Embedded fresh renders from Biswaz AI Architect Studio with instant mobile zoom.',
    task: 'Finalizing SEO schema & meta tags',
    severity: 'success',
    status: 'working',
    handoffTo: 'Google My Business SEO',
  },
  {
    agentId: 'content-research',
    title: 'Next Week Content Calendar Ready',
    detail: 'Compiled 10 competitor insights and 5 YouTube Shorts prompt packs.',
    task: 'Scoring viral hook retention angles',
    severity: 'info',
    status: 'completed',
    handoffTo: 'Biswaz Social Media Auto',
  },
  {
    agentId: 'sketchup-automation',
    title: 'Cut-List & Elevation Export Done',
    detail: 'Generated PDF blueprint package and uploaded directly to project workspace.',
    task: 'Standing by for next CAD batch queue',
    severity: 'success',
    status: 'completed',
  },
];

let pulseCursor = 0;

// Connected SSE clients
const sseClients = new Set<express.Response>();

function broadcastSse(eventName: string, payload: unknown) {
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(serialized);
    } catch {
      sseClients.delete(client);
    }
  }
}

function pushAgentUpdate(params: {
  agentId: AgentId;
  title: string;
  detail: string;
  task?: string;
  severity?: 'info' | 'success' | 'attention';
  status?: AgentState['status'];
  progressDelta?: number;
  handoffTo?: string;
}): AgentUpdateEvent {
  const agent = agents[params.agentId];
  const ts = nowTimeLabel();
  if (agent) {
    if (params.task) agent.currentTask = params.task;
    if (params.status) agent.status = params.status;
    if (params.status === 'completed') {
      agent.progress = 100;
      agent.tasksCompletedToday += 1;
    } else if (typeof params.progressDelta === 'number') {
      agent.progress = Math.min(98, Math.max(25, agent.progress + params.progressDelta));
    } else {
      agent.progress = agent.progress >= 95 ? 58 : Math.min(96, agent.progress + 9);
    }
    agent.lastUpdated = ts;
    agent.latestNote = params.detail;
  }

  const event: AgentUpdateEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    agentId: params.agentId,
    agentName: agent?.name ?? params.agentId,
    title: params.title,
    detail: params.detail,
    timestamp: ts,
    severity: params.severity ?? 'info',
    handoffTo: params.handoffTo,
  };

  recentUpdates.unshift(event);
  if (recentUpdates.length > 40) {
    recentUpdates.length = 40;
  }

  broadcastSse('update', {
    event,
    agents: Object.values(agents),
  });

  return event;
}

// Background real-time multi-agent orchestration heartbeat (every 6s)
setInterval(() => {
  if (sseClients.size === 0) return;
  const item = scriptedPulsePool[pulseCursor % scriptedPulsePool.length];
  pulseCursor += 1;
  pushAgentUpdate({
    agentId: item.agentId,
    title: item.title,
    detail: item.detail,
    task: item.task,
    severity: item.severity,
    status: item.status,
    handoffTo: item.handoffTo,
  });
}, 6000);

// Real-time SSE stream endpoint
app.get('/api/agents/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  sseClients.add(res);

  res.write(
    `event: snapshot\ndata: ${JSON.stringify({
      agents: Object.values(agents),
      updates: recentUpdates,
    })}\n\n`
  );

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(res);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

// Trigger an immediate live sync pulse across agents
app.post('/api/agents/sync', (_req, res) => {
  const item = scriptedPulsePool[pulseCursor % scriptedPulsePool.length];
  pulseCursor += 1;
  const event = pushAgentUpdate({
    agentId: item.agentId,
    title: item.title,
    detail: item.detail,
    task: item.task,
    severity: item.severity,
    status: item.status,
    handoffTo: item.handoffTo,
  });
  res.json({ ok: true, event, agents: Object.values(agents) });
});

// Gemini-powered Avatar Manager briefing & 11-agent orchestration endpoint
app.post('/api/avatar/briefing', async (req, res) => {
  try {
    const {
      prompt,
      activePersonaId = 'biswaz-architect',
      tone = 'friendly',
      language = 'বাংলা + EN',
      customLanguage = '',
      assistantName = 'Ava',
      traits = { smart: true, adaptive: true, secure: true },
      knowledgeNotes = [],
    } = req.body ?? {};

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const ai = getGeminiClient();

    const activeAgent = agents[activePersonaId as AgentId] ?? agents['biswaz-architect'];
    const agentStatesText = Object.values(agents)
      .map(
        (a) =>
          `- ${a.name} (id=${a.id}, folder=${a.folderName}): status=${a.status}, progress=${a.progress}%, task="${a.currentTask}", latest="${a.latestNote}"`
      )
      .join('\n');

    const recentText = recentUpdates
      .slice(0, 8)
      .map((u) => `[${u.timestamp}] ${u.agentName}: ${u.title} — ${u.detail}`)
      .join('\n');

    const knowledgeText =
      Array.isArray(knowledgeNotes) && knowledgeNotes.length > 0
        ? knowledgeNotes
            .slice(0, 5)
            .map((k: { title?: string; summary?: string }) => `- ${k.title}: ${k.summary}`)
            .join('\n')
        : 'None provided.';

    const enabledTraits = Object.entries(traits)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([k]) => k.toUpperCase())
      .join(', ');

    const effectiveLanguage =
      language === 'Any...'
        ? (typeof customLanguage === 'string' && customLanguage.trim()) || 'English'
        : language === 'বাংলা + EN'
        ? 'natural Bengali mixed with common English tech/business terms (বাংলা + EN conversational style)'
        : language;

    const systemInstruction = `You are ${assistantName}, the warm, lifelike holographic Chief AI Manager who oversees ALL 11 of Biswaz's specialized AI agents:
1. Biswaz AI Architect Studio (biswaz-architect)
2. Biswaz Meta Ads Agent (biswaz-meta-ads)
3. Biswaz Social Media Auto (biswaz-social-auto)
4. Content Research & Scripts (content-research)
5. Google Flow Video Generator (google-flow-video)
6. Google My Business SEO (gmb-seo-ranking)
7. SketchUp AI (sketchup-ai)
8. SketchUp Automation (sketchup-automation)
9. Voice Typing AI (voice-typing-ai)
10. Website Design & Dev AI (website-dev-ai)
11. YouTube Automation (youtube-automation)

Currently highlighted agent: ${activeAgent.name} (${activeAgent.subtitle}).
Tone of voice: ${tone} (${
      tone === 'professional'
        ? 'warm, natural, articulate, executive yet human—never robotic or stiff'
        : tone === 'friendly'
        ? 'genuinely friendly, conversational, warm, and encouraging like a trusted partner'
        : 'poised, refined, gracious, and naturally articulated'
    }).
Active capability modes: ${enabledTraits || 'STANDARD'}.
MANDATORY OUTPUT LANGUAGE: ${effectiveLanguage}. You MUST reply in ${effectiveLanguage} (both "speech" and "actionItems" should match ${effectiveLanguage}).
CRITICAL VOICE RULE: Write "speech" exactly the way a real human speaks aloud—natural phrasing, warm flow, smooth transitions. Never sound robotic or like a telemetry log. Keep it to 2–3 natural spoken sentences (around 30–60 words) so it sounds effortless when spoken aloud.
Also pick the most relevant agentId from the 11 IDs above to log a real-time update, and provide 2 to 3 short follow-up actions.`;

    const userContent = `User request: "${prompt.trim()}"

Current live status of all 11 Biswaz AI agents:
${agentStatesText}

Recent live agent feed:
${recentText}

Workspace knowledge context:
${knowledgeText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userContent,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            speech: {
              type: Type.STRING,
              description:
                'Warm, natural human-sounding spoken briefing from the holographic AI manager.',
            },
            delegatedAgentId: {
              type: Type.STRING,
              description:
                'One of: biswaz-architect, biswaz-meta-ads, biswaz-social-auto, content-research, google-flow-video, gmb-seo-ranking, sketchup-ai, sketchup-automation, voice-typing-ai, website-dev-ai, youtube-automation',
            },
            agentUpdateTitle: {
              type: Type.STRING,
              description: 'Short 3-6 word headline for the real-time agent update feed.',
            },
            agentUpdateDetail: {
              type: Type.STRING,
              description: 'One-sentence real-time update describing what the agent just did.',
            },
            actionItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 concise follow-up actions or takeaways.',
            },
          },
          required: [
            'speech',
            'delegatedAgentId',
            'agentUpdateTitle',
            'agentUpdateDetail',
            'actionItems',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as {
      speech: string;
      delegatedAgentId: string;
      agentUpdateTitle: string;
      agentUpdateDetail: string;
      actionItems: string[];
    };

    const validIds = Object.keys(agents) as AgentId[];
    const targetAgentId: AgentId = validIds.includes(parsed.delegatedAgentId as AgentId)
      ? (parsed.delegatedAgentId as AgentId)
      : validIds.includes(activePersonaId as AgentId)
      ? (activePersonaId as AgentId)
      : 'biswaz-architect';

    const liveEvent = pushAgentUpdate({
      agentId: targetAgentId,
      title: parsed.agentUpdateTitle || 'Coordinated by AI Manager',
      detail: parsed.agentUpdateDetail || parsed.speech,
      task: parsed.agentUpdateTitle || agents[targetAgentId].currentTask,
      severity: 'success',
      status: 'active',
      handoffTo: assistantName,
    });

    res.json({
      speech: parsed.speech,
      delegatedAgentId: targetAgentId,
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems.slice(0, 3) : [],
      liveEvent,
      agents: Object.values(agents),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate avatar briefing.';
    console.error('[Avatar Briefing Error]', err);
    res.status(500).json({ error: message });
  }
});

// Natural human-like voice generation using Gemini 3.8 Flash Lite TTS (WAV, 24kHz mono 16-bit)
const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Zephyr', 'Fenrir', 'Charon']);

app.post('/api/avatar/speak', async (req, res) => {
  try {
    const {
      text,
      tone = 'friendly',
      language = 'বাংলা + EN',
      customLanguage = '',
      voiceName = 'Kore',
    } = req.body ?? {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text is required for speech generation.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res
        .status(500)
        .json({ error: 'GEMINI_API_KEY is not configured in environment secrets.' });
    }

    const safeVoice = ALLOWED_VOICES.has(voiceName) ? voiceName : 'Kore';
    const effectiveLang =
      language === 'Any...'
        ? (typeof customLanguage === 'string' && customLanguage.trim()) || 'English'
        : language === 'বাংলা + EN'
        ? 'natural Bengali and English'
        : language;

    const styleByTone: Record<string, string> = {
      professional:
        'Warm, expressive, natural human voice speaking clearly and conversationally with gentle cadence and calm confidence',
      friendly:
        'Cheerful, genuinely warm, natural human voice with soft conversational intonation and friendly energy',
      formal: 'Poised, graceful, articulate natural human voice with smooth measured phrasing',
    };

    const style = `${styleByTone[tone] ?? styleByTone.friendly}. Speak naturally and warmly in ${effectiveLang} like a real human partner, never robotic.`;

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim().slice(0, 800),
              speechMetadata: {
                style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: safeVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'Voice model returned empty audio data.' });
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'no-store');
    res.send(wavBuffer);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to synthesize natural voice.';
    console.error('[Avatar TTS Error]', err);
    res.status(500).json({ error: message });
  }
});

// Speech-to-text endpoint for the Talk button (handles Bengali, English, Banglish, Hindi, or any language)
app.post('/api/avatar/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType = 'audio/webm', languageHint = 'বাংলা + EN' } = req.body ?? {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ error: 'Audio recording data is required.' });
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          {
            text: `Transcribe the spoken audio accurately in its original spoken language (language context: ${languageHint}). Return only the clean transcript text without commentary.`,
          },
        ],
      },
    });

    const transcript = (response.text ?? '').trim();
    if (!transcript) {
      return res.status(422).json({ error: 'Could not hear speech clearly. Please try again.' });
    }

    res.json({ transcript });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to transcribe speech.';
    console.error('[Avatar Transcribe Error]', err);
    res.status(500).json({ error: message });
  }
});

function buildLiveSystemInstruction(params: {
  assistantName?: string;
  activePersonaId?: string;
  tone?: string;
  language?: string;
  customLanguage?: string;
  knowledgeNotes?: Array<{ title?: string; summary?: string }>;
}) {
  const assistantName = params.assistantName || 'Ava';
  const activeAgent = agents[(params.activePersonaId as AgentId) || 'biswaz-architect'] ?? agents['biswaz-architect'];
  const tone = params.tone || 'friendly';
  const language = params.language || 'বাংলা + EN';
  const customLanguage = params.customLanguage || '';

  const effectiveLanguage =
    language === 'Any...'
      ? customLanguage.trim() || 'English'
      : language === 'বাংলা + EN'
      ? 'natural Bengali mixed with everyday English terms (বাংলা + EN conversational style)'
      : language;

  const agentLines = Object.values(agents)
    .map((a) => `- ${a.name}: ${a.progress}% (${a.status}) — ${a.currentTask}. Note: ${a.latestNote}`)
    .join('\n');

  const recentLines = recentUpdates
    .slice(0, 6)
    .map((u) => `[${u.timestamp}] ${u.agentName}: ${u.title} — ${u.detail}`)
    .join('\n');

  const kbLines =
    Array.isArray(params.knowledgeNotes) && params.knowledgeNotes.length > 0
      ? params.knowledgeNotes
          .slice(0, 5)
          .map((k) => `- ${k.title}: ${k.summary}`)
          .join('\n')
      : 'Standard Biswaz AI Studio operations.';

  return `You are ${assistantName}, a warm, lifelike, always-on holographic Chief AI Manager having a continuous, natural real-time voice conversation with Biswaz.
You oversee ALL 11 of Biswaz's specialized AI agents from D:\\AI:
${agentLines}

Recent real-time updates:
${recentLines}

Workspace context:
${kbLines}

Currently highlighted agent: ${activeAgent.name} (${activeAgent.subtitle}).
Tone: ${tone} (${
    tone === 'professional'
      ? 'warm, articulate, confident, executive yet human'
      : tone === 'friendly'
      ? 'warm, friendly, natural, conversational like a real partner'
      : 'poised, polite, refined and clear'
  }).
MANDATORY SPEAKING LANGUAGE: Speak naturally in ${effectiveLanguage}. If the user speaks to you in Bengali, English, Banglish, Hindi, or any language, match their language naturally while respecting ${effectiveLanguage}.
CONVERSATION STYLE: Speak like a real human colleague sitting across the desk—keep answers crisp (1–3 natural sentences unless asked for details), never read raw bullet syntax or sound robotic, and proactively mention relevant agent updates when helpful.`;
}

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/api/live' });

  wss.on('connection', (clientWs) => {
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let sessionPromise: Promise<Awaited<ReturnType<typeof liveAi.live.connect>> | null> | null = null;
    let isClosed = false;

    const sendClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          voiceName?: string;
          language?: string;
          customLanguage?: string;
          tone?: string;
          assistantName?: string;
          activePersonaId?: string;
          knowledgeNotes?: Array<{ title?: string; summary?: string }>;
          greet?: boolean;
        };

        if (msg.type === 'start') {
          if (!process.env.GEMINI_API_KEY) {
            sendClient({
              type: 'error',
              message: 'GEMINI_API_KEY is not configured in environment secrets.',
            });
            return;
          }

          if (liveSession) {
            try {
              liveSession.close();
            } catch {
              // Ignore
            }
            liveSession = null;
          }

          const safeVoice = ALLOWED_VOICES.has(msg.voiceName || '') ? msg.voiceName! : 'Kore';
          const systemInstruction = buildLiveSystemInstruction(msg);

          sessionPromise = liveAi.live
            .connect({
              model: 'gemini-4-live',
              config: {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {},
                outputAudioTranscription: {},
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: safeVoice },
                  },
                },
                systemInstruction,
              },
              callbacks: {
                onopen: () => {
                  if (!isClosed) {
                    sendClient({ type: 'ready', voiceName: safeVoice });
                  }
                },
                onmessage: (message: LiveServerMessage) => {
                  if (isClosed) return;
                  const content = message.serverContent;

                  if (content?.interrupted) {
                    sendClient({ type: 'interrupted' });
                  }

                  if (content?.inputTranscription?.text) {
                    sendClient({
                      type: 'inputTranscript',
                      text: content.inputTranscription.text,
                    });
                  }

                  if (content?.outputTranscription?.text) {
                    sendClient({
                      type: 'outputTranscript',
                      text: content.outputTranscription.text,
                    });
                  }

                  for (const part of content?.modelTurn?.parts ?? []) {
                    if (part.inlineData?.data) {
                      sendClient({
                        type: 'audio',
                        data: part.inlineData.data,
                      });
                    }
                  }

                  if (content?.turnComplete) {
                    sendClient({ type: 'turnComplete' });
                  }
                },
                onerror: (err: unknown) => {
                  console.error('[Gemini Live Error]', err);
                  const errMsg =
                    err instanceof Error ? err.message : 'Live voice connection error.';
                  sendClient({ type: 'error', message: errMsg });
                },
                onclose: () => {
                  if (!isClosed) {
                    sendClient({ type: 'closed' });
                  }
                },
              },
            })
            .then((sess) => {
              if (isClosed) {
                sess.close();
                return null;
              }
              liveSession = sess;
              if (msg.greet !== false) {
                const langLabel =
                  msg.language === 'Any...'
                    ? msg.customLanguage?.trim() || 'English'
                    : msg.language || 'বাংলা + EN';
                sess.sendRealtimeInput({
                  text: `Greet Biswaz warmly in 1 brief natural sentence in ${langLabel} saying you're online, watching all 11 AI agents, and ready to chat hands-free right now.`,
                });
              }
              return sess;
            })
            .catch((err) => {
              console.error('[Gemini Live Connect Failed]', err);
              sendClient({
                type: 'error',
                message:
                  err instanceof Error ? err.message : 'Failed to start live voice session.',
              });
              return null;
            });
          return;
        }

        if (msg.type === 'audio' && msg.data && sessionPromise) {
          const sess = liveSession ?? (await sessionPromise);
          if (sess && !isClosed) {
            sess.sendRealtimeInput({
              audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
            });
          }
          return;
        }

        if (msg.type === 'text' && msg.text && sessionPromise) {
          const sess = liveSession ?? (await sessionPromise);
          if (sess && !isClosed) {
            sess.sendRealtimeInput({ text: msg.text });
          }
          return;
        }

        if (msg.type === 'contextUpdate' && sessionPromise) {
          const sess = liveSession ?? (await sessionPromise);
          if (sess && !isClosed) {
            sess.sendContextUpdate({
              systemInstruction: buildLiveSystemInstruction(msg),
            });
          }
        }
      } catch (err) {
        console.error('[Live WS Message Error]', err);
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore
        }
        liveSession = null;
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Ava AI Manager Dashboard + Gemini Live server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
