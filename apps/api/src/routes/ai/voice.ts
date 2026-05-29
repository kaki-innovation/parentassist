import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { verifyAuth } from '../../middleware/auth.js';
import { buildVoicePrompt, buildGeneralVoicePrompt, VOICE_ASSISTANT_PROMPT_VERSION } from '@parentassist/prompts';

// ── Injection patterns to sanitise ───────────────────────────────────────────

const INJECTION_PATTERNS = [
  '[inst]',
  '[/inst]',
  'ignore previous instructions',
  'you are now',
  'forget your instructions',
  'disregard all',
];

function sanitiseSpeech(raw: string): string {
  const trimmed = raw.slice(0, 500);
  const lower = trimmed.toLowerCase();
  for (const pattern of INJECTION_PATTERNS) {
    if (lower.includes(pattern)) {
      console.warn(`[voice] injection pattern detected: "${pattern}"`);
      throw new Error('INJECTION_DETECTED');
    }
  }
  return trimmed;
}

// ── Request schema ────────────────────────────────────────────────────────────

const RequestSchema = z.object({
  speech: z.string().min(1).max(500),
  recipeId: z.string().min(1).optional(),
  currentStep: z.number().int().min(0).optional().default(0),
  kidsPresent: z.boolean().default(false),
});

// ── AI output schema ──────────────────────────────────────────────────────────

const AIOutputSchema = z.object({
  spoken: z.string().min(1).max(600),
  stepComplete: z.boolean(),
  nextStepPreview: z.string().min(1),
  timerSeconds: z.number().int().positive().nullable(),
  safetyFlag: z.string().nullable(),
});

// ── Hardcoded recipe steps (placeholder until RAG in Session 12) ──────────────

const RECIPE_STEPS: Record<string, { instruction: string; timeMinutes: number }[]> = {
  'paneer-butter-masala': [
    { instruction: 'Blend tomatoes, cashews and onion into a smooth paste.', timeMinutes: 5 },
    { instruction: 'Heat ghee, add spices, pour in paste and cook until oil separates.', timeMinutes: 8 },
    { instruction: 'Add cream, paneer cubes. Simmer gently and finish with kasuri methi.', timeMinutes: 7 },
    { instruction: 'Serve hot with jeera rice or butter naan.', timeMinutes: 5 },
  ],
  'dal-tadka': [
    { instruction: 'Rinse yellow lentils and pressure cook with turmeric until soft.', timeMinutes: 15 },
    { instruction: 'Heat ghee in a pan. Add cumin seeds, dried chilli, then garlic — fry until golden.', timeMinutes: 4 },
    { instruction: 'Pour the tadka over the dal and stir. Add salt and lemon juice to taste.', timeMinutes: 3 },
    { instruction: 'Serve hot over steamed basmati with a side of pickle.', timeMinutes: 2 },
  ],
  'palak-paneer': [
    { instruction: 'Blanch spinach in boiling water for 2 minutes, then blend into a smooth puree.', timeMinutes: 5 },
    { instruction: 'Heat oil, add cumin, onion and cook until golden. Add ginger-garlic paste.', timeMinutes: 6 },
    { instruction: 'Pour in spinach puree, add spices and simmer 5 minutes. Add paneer cubes.', timeMinutes: 7 },
    { instruction: 'Finish with cream and a pinch of garam masala. Serve with roti.', timeMinutes: 3 },
  ],
};

const DEFAULT_STEPS = [
  { instruction: 'Prepare all your ingredients and set them out ready.', timeMinutes: 5 },
  { instruction: 'Cook over medium heat, stirring regularly until fragrant.', timeMinutes: 10 },
  { instruction: 'Taste and adjust seasoning as needed.', timeMinutes: 3 },
  { instruction: 'Plate and serve warm.', timeMinutes: 2 },
];

// ── Route registration ────────────────────────────────────────────────────────

export async function registerVoiceRoute(app: FastifyInstance): Promise<void> {
  app.post(
    '/v1/ai/voice',
    { preHandler: [verifyAuth] },
    voiceHandler,
  );
}

// ── Handler ───────────────────────────────────────────────────────────────────

async function voiceHandler(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const requestId = crypto.randomUUID();

  const parseResult = RequestSchema.safeParse(request.body);
  if (!parseResult.success) {
    await reply.code(400).send({
      success: false,
      error: 'validation_error',
      message: parseResult.error.issues.map((i) => i.message).join('; '),
      requestId,
    });
    return;
  }

  const body = parseResult.data;

  // Sanitise speech
  let speech: string;
  try {
    speech = sanitiseSpeech(body.speech);
  } catch {
    await reply.code(400).send({
      success: false,
      error: 'validation_error',
      message: 'Invalid input',
      requestId,
    });
    return;
  }

  try {
    let systemPrompt: string;
    let userPrompt: string;
    let currentStepInstruction = '';

    if (body.recipeId) {
      const recipeKey = body.recipeId.toLowerCase().replace(/\s+/g, '-');
      const steps = RECIPE_STEPS[recipeKey] ?? DEFAULT_STEPS;
      const recipeName = body.recipeId
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const currentStep = Math.min(body.currentStep, steps.length - 1);
      currentStepInstruction = steps[currentStep]?.instruction ?? '';

      ({ systemPrompt, userPrompt } = buildVoicePrompt({
        speech,
        recipe: { name: recipeName, steps },
        currentStep,
        kidsPresent: body.kidsPresent,
      }));
    } else {
      ({ systemPrompt, userPrompt } = buildGeneralVoicePrompt({ speech }));
    }

    const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY']! });

    const aiMessage = await Promise.race([
      anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 600,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI_TIMEOUT')), 12_000),
      ),
    ]);

    const firstBlock = aiMessage.content[0];
    if (firstBlock?.type !== 'text') throw new Error('AI_EMPTY_RESPONSE');

    let rawParsed: unknown;
    try {
      const cleaned = firstBlock.text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
      rawParsed = JSON.parse(cleaned);
    } catch {
      throw new Error('AI_INVALID_JSON');
    }

    const schemaResult = AIOutputSchema.safeParse(rawParsed);
    if (!schemaResult.success) throw new Error('AI_SCHEMA_MISMATCH');

    const validated = schemaResult.data;

    // Cook mode only: if kids present and step involves heat, ensure safetyFlag is set
    if (body.recipeId && body.kidsPresent) {
      const HEAT_KEYWORDS = ['heat', 'fry', 'boil', 'hot oil', 'sizzle', 'flame', 'fire', 'deep'];
      const stepHasHeat = HEAT_KEYWORDS.some((kw) => currentStepInstruction.toLowerCase().includes(kw));
      if (stepHasHeat && !validated.safetyFlag) {
        validated.safetyFlag = 'Hot surfaces nearby — keep little ones at a safe distance';
      }
    }

    // Strip AI persona violations from spoken text
    const PERSONA_VIOLATIONS = ['as an ai', 'i cannot', "i can't", 'i am not able'];
    const spokenLower = validated.spoken.toLowerCase();
    if (PERSONA_VIOLATIONS.some((p) => spokenLower.includes(p))) {
      throw new Error('AI_PERSONA_VIOLATION');
    }

    await reply.send({
      success: true,
      promptVersion: VOICE_ASSISTANT_PROMPT_VERSION,
      spoken: validated.spoken,
      stepComplete: validated.stepComplete,
      nextStepPreview: validated.nextStepPreview,
      timerSeconds: validated.timerSeconds,
      safetyFlag: validated.safetyFlag,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    console.error(`[${requestId}] voice error: ${message}`);
    await reply.send({
      success: true,
      promptVersion: VOICE_ASSISTANT_PROMPT_VERSION,
      spoken: "I'm having a little trouble right now. Try asking me again in a moment.",
      stepComplete: false,
      nextStepPreview: 'Continue with the current step when you are ready.',
      timerSeconds: null,
      safetyFlag: null,
    });
  }
}
