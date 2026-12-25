import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Simple sliding-window rate limiter for AI routes (20 requests / minute / IP)
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

function aiRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = (req.ip || req.socket.remoteAddress || 'unknown').toString();
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many AI requests. Please wait a minute and try again.',
    });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  next();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function runTextInteraction(
  prompt: string,
  systemInstruction: string,
  jsonSchema?: Record<string, unknown>
): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error(
      'AI assistant is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets to enable AI features.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    ...(jsonSchema
      ? {
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: jsonSchema,
          },
        }
      : {}),
  });

  return interaction.output_text?.trim() || '';
}

function handleAiError(res: Response, error: unknown) {
  const errObj = error as { statusCode?: number; status?: number; message?: string };
  const status = errObj?.statusCode || errObj?.status || 500;
  const message =
    errObj?.message || 'Unable to reach the AI service right now. Please try again shortly.';
  console.error('[AI Route Error]', message);
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
}

// Health and feature readiness
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'campusconnect', time: new Date().toISOString() });
});

app.get('/api/status', (_req, res) => {
  res.json({
    aiConfigured: Boolean(getGeminiClient()),
    turnConfigured: Boolean(process.env.VITE_TURN_SERVER_URL),
    vapidConfigured: Boolean(process.env.VITE_FIREBASE_VAPID_KEY),
  });
});

// 1. Summarize chat discussion
app.post('/api/ai/summarize-chat', aiRateLimit, async (req, res) => {
  try {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-60) : [];
    const chatName = clampString(req.body?.chatName, 80) || 'Campus Chat';
    if (messages.length === 0) {
      res.status(400).json({ error: 'Provide at least one message to summarize.' });
      return;
    }
    const transcript = messages
      .map((m: { senderName?: unknown; text?: unknown }) => {
        const sender = clampString(m?.senderName, 50) || 'Student';
        const text = clampString(m?.text, 500);
        return text ? `${sender}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const output = await runTextInteraction(
      `Summarize this conversation from "${chatName}". Include: Key Takeaways, Decisions Made, and Deadlines/Action Items.\n\n${transcript}`,
      'You are CampusConnect Study Assistant. Write concise, scannable plain-text summaries for college students with short bullet points and no filler.'
    );
    res.json({ result: output });
  } catch (error) {
    handleAiError(res, error);
  }
});

// 2. Summarize shared notes / document text
app.post('/api/ai/summarize-notes', aiRateLimit, async (req, res) => {
  try {
    const content = clampString(req.body?.content, 12000);
    const title = clampString(req.body?.title, 120) || 'Study Notes';
    if (!content) {
      res.status(400).json({ error: 'Paste note text or document content to summarize.' });
      return;
    }
    const output = await runTextInteraction(
      `Summarize "${title}" into a crisp revision sheet with Core Concepts, Key Definitions, and Exam Reminders.\n\n${content}`,
      'You are an academic tutor helping college students revise quickly. Keep structure clean and accurate.'
    );
    res.json({ result: output });
  } catch (error) {
    handleAiError(res, error);
  }
});

// 3. Generate study questions from notes
app.post('/api/ai/study-questions', aiRateLimit, async (req, res) => {
  try {
    const content = clampString(req.body?.content, 12000);
    const count = Math.min(Math.max(Number(req.body?.count) || 5, 3), 10);
    if (!content) {
      res.status(400).json({ error: 'Provide lecture notes or a topic to generate questions.' });
      return;
    }
    const raw = await runTextInteraction(
      `Generate ${count} college-level practice questions with concise model answers from these notes:\n\n${content}`,
      'Return valid JSON matching the schema.',
      {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            question: { type: 'string' },
            answer: { type: 'string' },
            difficulty: { type: 'string' },
          },
          required: ['question', 'answer', 'difficulty'],
        },
      }
    );
    const items = JSON.parse(raw || '[]');
    res.json({ questions: items });
  } catch (error) {
    handleAiError(res, error);
  }
});

// 4. Explain academic topic
app.post('/api/ai/explain', aiRateLimit, async (req, res) => {
  try {
    const topic = clampString(req.body?.topic, 400);
    const level = clampString(req.body?.level, 40) || 'undergraduate';
    if (!topic) {
      res.status(400).json({ error: 'Enter a topic or question to explain.' });
      return;
    }
    const output = await runTextInteraction(
      `Explain "${topic}" clearly for a ${level} student. Give a simple intuition, one real-world example, and a 1-line summary.`,
      'You are a patient, crystal-clear college tutor. Avoid jargon unless you define it.'
    );
    res.json({ result: output });
  } catch (error) {
    handleAiError(res, error);
  }
});

// 5. Translate message
app.post('/api/ai/translate', aiRateLimit, async (req, res) => {
  try {
    const text = clampString(req.body?.text, 2000);
    const targetLanguage = clampString(req.body?.targetLanguage, 40) || 'Hindi';
    if (!text) {
      res.status(400).json({ error: 'Provide message text to translate.' });
      return;
    }
    const output = await runTextInteraction(
      `Translate the following message into ${targetLanguage}. Return only the translated message.\n\n${text}`,
      'You are an accurate multilingual translator for college students.'
    );
    res.json({ result: output });
  } catch (error) {
    handleAiError(res, error);
  }
});

// 6. Smart reply suggestions
app.post('/api/ai/smart-replies', aiRateLimit, async (req, res) => {
  try {
    const lastMessage = clampString(req.body?.lastMessage, 600);
    const context = clampString(req.body?.context, 600);
    if (!lastMessage) {
      res.status(400).json({ error: 'A message is required for reply suggestions.' });
      return;
    }
    const raw = await runTextInteraction(
      `Suggest 3 natural, brief student chat replies (max 10 words each) to this message.\nContext: ${context}\nMessage: "${lastMessage}"`,
      'Return strictly a JSON array of 3 strings.',
      {
        type: 'array',
        items: { type: 'string' },
      }
    );
    const replies = JSON.parse(raw || '[]').slice(0, 3);
    res.json({ replies });
  } catch (error) {
    handleAiError(res, error);
  }
});

// 7. Natural language campus search
app.post('/api/ai/search-campus', aiRateLimit, async (req, res) => {
  try {
    const query = clampString(req.body?.query, 300);
    const posts = Array.isArray(req.body?.posts) ? req.body.posts.slice(0, 40) : [];
    if (!query || posts.length === 0) {
      res.status(400).json({ error: 'Provide a search query and campus posts.' });
      return;
    }
    const serialized = posts
      .map(
        (p: { id?: unknown; title?: unknown; category?: unknown; body?: unknown }) =>
          `[${clampString(p?.id, 60)}] (${clampString(p?.category, 30)}) ${clampString(p?.title, 120)} — ${clampString(p?.body, 220)}`
      )
      .join('\n');

    const raw = await runTextInteraction(
      `Query: "${query}"\nPosts:\n${serialized}\nReturn matching post IDs and a 1-sentence answer.`,
      'Return valid JSON matching the schema.',
      {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          matchedIds: { type: 'array', items: { type: 'string' } },
        },
        required: ['answer', 'matchedIds'],
      }
    );
    res.json(JSON.parse(raw || '{"answer":"","matchedIds":[]}'));
  } catch (error) {
    handleAiError(res, error);
  }
});

// 8. Extract assignments / study tasks
app.post('/api/ai/study-tasks', aiRateLimit, async (req, res) => {
  try {
    const content = clampString(req.body?.content, 8000);
    if (!content) {
      res.status(400).json({ error: 'Provide chat text or syllabus notes to extract tasks.' });
      return;
    }
    const raw = await runTextInteraction(
      `Extract concrete assignments, lab submissions, and study tasks with any mentioned due dates:\n\n${content}`,
      'Return valid JSON matching the schema.',
      {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            due: { type: 'string' },
            priority: { type: 'string' },
          },
          required: ['title', 'due', 'priority'],
        },
      }
    );
    res.json({ tasks: JSON.parse(raw || '[]') });
  } catch (error) {
    handleAiError(res, error);
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get(/.*/, (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusConnect server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
