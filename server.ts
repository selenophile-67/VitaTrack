import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '4mb' }));

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface AssistantRequestBody {
  message?: unknown;
  history?: unknown;
  profileContext?: unknown;
}

interface YogaAnalyzeBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  targetPoseName?: unknown;
  userContext?: unknown;
}

interface MealSuggestionsBody {
  profileContext?: unknown;
  remainingMacros?: unknown;
  mealPreference?: unknown;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function parseGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error || 'AI service error.');
  let status = 500;
  let cleanMessage = raw;

  try {
    const parsed = JSON.parse(raw);
    const errObj = parsed?.error || parsed;
    if (typeof errObj?.code === 'number') {
      status = errObj.code;
    }
    if (typeof errObj?.message === 'string' && errObj.message.trim()) {
      cleanMessage = errObj.message.trim();
    }
  } catch {
    // Not raw JSON; inspect text markers
  }

  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    status = 503;
    if (cleanMessage === raw) {
      cleanMessage = 'The AI wellness model is temporarily busy. Please try again in a moment.';
    }
  } else if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    status = 429;
    cleanMessage = 'AI request limit reached temporarily. Please wait a moment and try again.';
  } else if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    status = 403;
    cleanMessage = 'Gemini API key permission issue. Please check Settings > Secrets.';
  }

  return { status, message: cleanMessage };
}

function isTransientError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('fetch failed')
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s (503 UNAVAILABLE).`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function generateWithRetryAndFallback(
  ai: GoogleGenAI,
  buildRequest: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const attempts: { model: string; timeoutMs: number; delayBeforeMs: number }[] = [
    { model: 'gemini-4-hydrogen', timeoutMs: 11000, delayBeforeMs: 0 },
    { model: 'gemini-3.1-flash-lite', timeoutMs: 11000, delayBeforeMs: 250 },
    { model: 'gemini-3.1-flash-lite', timeoutMs: 11000, delayBeforeMs: 600 },
  ];
  let lastError: unknown;

  for (const step of attempts) {
    if (step.delayBeforeMs > 0) {
      await sleep(step.delayBeforeMs);
    }
    try {
      const res = await withTimeout(
        ai.models.generateContent(buildRequest(step.model)),
        step.timeoutMs,
        step.model
      );
      if (res.text && res.text.trim()) {
        return res;
      }
      throw new Error('Model returned an empty response.');
    } catch (err) {
      lastError = err;
      if (!isTransientError(err)) {
        break;
      }
    }
  }

  throw lastError;
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'vitatrack-api' });
});

app.post('/api/assistant/chat', async (req: Request, res: Response) => {
  try {
    const body = req.body as AssistantRequestBody;
    const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!rawMessage || rawMessage.length > 1500) {
      res.status(400).json({
        error: 'Please enter a message between 1 and 1,500 characters.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets yet.',
      });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    const sanitizedHistory: ChatTurn[] = rawHistory
      .filter(
        (item): item is ChatTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatTurn).role === 'user' || (item as ChatTurn).role === 'model') &&
          typeof (item as ChatTurn).text === 'string' &&
          (item as ChatTurn).text.trim().length > 0 &&
          (item as ChatTurn).text.length <= 2000
      )
      .map((item) => ({ role: item.role, text: item.text.trim() }));

    // Ensure conversation contents begin with a user turn and alternate cleanly
    while (sanitizedHistory.length > 0 && sanitizedHistory[0].role !== 'user') {
      sanitizedHistory.shift();
    }
    const alternatingHistory: ChatTurn[] = [];
    for (const turn of sanitizedHistory) {
      const prev = alternatingHistory[alternatingHistory.length - 1];
      if (!prev || prev.role !== turn.role) {
        alternatingHistory.push(turn);
      }
    }
    if (alternatingHistory[alternatingHistory.length - 1]?.role === 'user') {
      alternatingHistory.pop();
    }

    const profileCtx =
      body?.profileContext && typeof body.profileContext === 'object'
        ? JSON.stringify(body.profileContext).slice(0, 2500)
        : '{}';

    const systemInstruction = `You are VitaTrack's Personal Fitness & Wellness Companion.
You provide supportive, practical, evidence-informed fitness, yoga, hydration, sleep, nutrition, and recovery guidance personalized to the user's profile and daily activity context.

User Wellness Context (JSON):
${profileCtx}

Strict Safety & Quality Guidelines:
1. Personalize routines to the user's age, fitness level, daily activity level, primary goal, health conditions/limitations, and pregnancy/postpartum status if present.
2. For youth/teens (<18), keep advice encouraging, balanced, sports/mobility-oriented, and never recommend extreme calorie restriction or unsafe weight loss.
3. For seniors (60+), prioritize joint safety, balance, chair/supported options, and gradual progression while respecting individual ability.
4. For pregnant or postpartum users, emphasize gentle movement and explicitly advise confirming routines with their obstetric or healthcare provider.
5. NEVER diagnose medical conditions, interpret abnormal vitals/cycles as diseases (such as PCOS, endometriosis, arrhythmia, or hypoxia), or prescribe medication.
6. If the user mentions concerning symptoms (chest pain, severe dizziness, fainting, shortness of breath, severely low SpO2), immediately advise seeking medical attention or emergency services.
7. Keep responses clear, concise (typically 80–220 words), structured with actionable steps when suggesting routines, and encouraging without guilt or body shaming.`;

    const contents = [
      ...alternatingHistory.map((turn) => ({
        role: turn.role,
        parts: [{ text: turn.text }],
      })),
      {
        role: 'user',
        parts: [{ text: rawMessage }],
      },
    ];

    const response = await generateWithRetryAndFallback(ai, (model) => ({
      model,
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    }));

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'The wellness assistant returned an empty response. Please try again.',
      });
      return;
    }

    res.json({ reply });
  } catch (error: unknown) {
    const parsed = parseGeminiError(error);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

app.post('/api/yoga/analyze-pose', async (req: Request, res: Response) => {
  try {
    const body = req.body as YogaAnalyzeBody;
    const rawBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
    const mimeType =
      body?.mimeType === 'image/png' || body?.mimeType === 'image/webp'
        ? body.mimeType
        : 'image/jpeg';
    const targetPoseName =
      typeof body?.targetPoseName === 'string' ? body.targetPoseName.trim().slice(0, 120) : '';

    if (!rawBase64 || rawBase64.length > 3_500_000 || !targetPoseName) {
      res.status(400).json({
        error: 'A valid camera frame and target yoga pose name are required.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets yet.',
      });
      return;
    }

    const userContext =
      body?.userContext && typeof body.userContext === 'object'
        ? JSON.stringify(body.userContext).slice(0, 1200)
        : '{}';

    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

    const response = await generateWithRetryAndFallback(ai, (model) => ({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text: `Analyze this camera frame of a person attempting the yoga pose "${targetPoseName}".
User profile safety context: ${userContext}.

Evaluate carefully:
1. Is a person visible and attempting a posture resembling "${targetPoseName}"? If no person is clearly in frame or the pose is not visible, set personVisible=false and give friendly framing guidance (e.g. step back so full torso/shoulders/arms fit in view).
2. Provide an alignmentScore (0 to 100) reflecting posture alignment if visible (0 if not visible).
3. List 1 to 3 concrete posture strengths observed.
4. List 1 to 3 gentle, actionable alignment corrections (e.g. "Relax your shoulders down away from your ears", "Soften your front knee directly above your ankle").
5. Provide one safetyTip tailored to their age/limitations/pregnancy status without diagnosing anything.`,
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            personVisible: { type: Type.BOOLEAN },
            detectedMatch: { type: Type.BOOLEAN },
            alignmentScore: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            corrections: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            safetyTip: { type: Type.STRING },
          },
        },
      },
    }));

    const text = (response.text ?? '{}').trim();
    const parsed = JSON.parse(text);
    res.json({ analysis: parsed });
  } catch (error: unknown) {
    const parsed = parseGeminiError(error);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

app.post('/api/nutrition/meal-suggestions', async (req: Request, res: Response) => {
  try {
    const body = req.body as MealSuggestionsBody;
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets yet.',
      });
      return;
    }

    const profileCtx =
      body?.profileContext && typeof body.profileContext === 'object'
        ? JSON.stringify(body.profileContext).slice(0, 1500)
        : '{}';
    const remainingMacros =
      body?.remainingMacros && typeof body.remainingMacros === 'object'
        ? JSON.stringify(body.remainingMacros).slice(0, 500)
        : '{}';
    const mealPreference =
      typeof body?.mealPreference === 'string' ? body.mealPreference.slice(0, 120) : 'balanced meal';

    const response = await generateWithRetryAndFallback(ai, (model) => ({
      model,
      contents: `Suggest 3 balanced, practical meal or snack ideas for a "${mealPreference}".
User context: ${profileCtx}
Remaining daily nutrition targets: ${remainingMacros}

Safety rules:
- Respect dietaryPreferences strictly (e.g. Vegetarian, Vegan, Gluten-free, Dairy-free).
- Keep nutrition advice supportive and nourishing; never recommend extreme calorie restriction, especially for youth (<18) or pregnant/postpartum users.
- Provide realistic home-cooked or simple everyday food portions with approximate calories, proteinG, carbsG, and fatsG.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            meals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  mealName: { type: Type.STRING },
                  mealType: { type: Type.STRING },
                  description: { type: Type.STRING },
                  calories: { type: Type.INTEGER },
                  proteinG: { type: Type.INTEGER },
                  carbsG: { type: Type.INTEGER },
                  fatsG: { type: Type.INTEGER },
                },
              },
            },
          },
        },
      },
    }));

    const parsed = JSON.parse((response.text ?? '{"meals":[]}').trim());
    res.json(parsed);
  } catch (error: unknown) {
    const parsed = parseGeminiError(error);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VitaTrack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VitaTrack server:', err);
  process.exit(1);
});
