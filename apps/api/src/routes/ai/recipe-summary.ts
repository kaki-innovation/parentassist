import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { verifyAuth } from '../../middleware/auth.js';
import * as redis from '../../services/redis.js';
import { supabaseAdmin } from '../../services/supabase.js';
import { buildRecipeSummaryPrompt, RECIPE_SUMMARY_PROMPT_VERSION } from '@parentassist/prompts';

const MEAL_TIME_PHRASES: Record<string, string> = {
  breakfast: 'this morning',
  lunch: 'this afternoon',
  dinner: 'tonight',
  snack: 'a snack',
};

const RequestSchema = z.object({
  recipeId: z.string().min(1),
  recipeName: z.string().min(1).max(200),
  timeMinutes: z.number().int().positive(),
  diet: z.string().min(1),
  servings: z.number().int().positive(),
  mealType: z.string().optional(),
});

const StepSchema = z.object({
  instruction: z.string().min(1),
  time: z.string().min(1),
});

const IngredientSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().min(1),
  category: z.enum(['vegetable', 'dairy', 'pantry', 'snack', 'other']),
});

const AIOutputSchema = z.object({
  summary: z.string().min(1).max(600),
  steps: z.array(StepSchema).min(1).max(8),
  ingredients: z.array(IngredientSchema).min(1).max(20),
});

// Cache key version — bump when output schema changes
const CACHE_VERSION = 'v2';

export async function registerRecipeSummaryRoute(app: FastifyInstance): Promise<void> {
  app.post(
    '/v1/ai/recipe-summary',
    { preHandler: [verifyAuth] },
    recipeSummaryHandler,
  );
}

async function recipeSummaryHandler(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const requestId = crypto.randomUUID();
  const userId = request.userId;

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
  const timePhrase = MEAL_TIME_PHRASES[body.mealType ?? ''] ?? 'tonight';
  const fallbackSummary = `A great choice for ${timePhrase} — quick, delicious and loved by kids.`;
  const fallbackSteps = [
    { instruction: `Prepare all ingredients for ${body.recipeName} and set aside.`, time: '5 min' },
    { instruction: 'Heat pan over medium heat and add oil or ghee.', time: '2 min' },
    { instruction: 'Cook following the recipe method, stirring as needed.', time: `${Math.max(5, body.timeMinutes - 10)} min` },
    { instruction: 'Season to taste and serve hot.', time: '3 min' },
  ];
  const fallbackIngredients = [
    { name: 'Main ingredient', quantity: '2 cups', category: 'other' as const },
    { name: 'Oil or ghee', quantity: '2 tbsp', category: 'pantry' as const },
    { name: 'Salt', quantity: 'to taste', category: 'pantry' as const },
    { name: 'Spices', quantity: '1 tsp each', category: 'pantry' as const },
  ];

  const cacheKey = `recipe-summary:${CACHE_VERSION}:${body.recipeId}:${body.mealType ?? 'dinner'}:${userId.slice(0, 8)}`;

  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      const payload = JSON.parse(cached) as {
        summary: string;
        steps: { instruction: string; time: string }[];
        ingredients?: { name: string; quantity: string; category: string }[];
      };
      // Only use cache if it has ingredients (v2+ cache)
      if (payload.ingredients?.length) {
        await reply.send({
          success: true,
          fromCache: true,
          promptVersion: RECIPE_SUMMARY_PROMPT_VERSION,
          summary: payload.summary,
          steps: payload.steps ?? fallbackSteps,
          ingredients: payload.ingredients,
        });
        return;
      }
    }

    const [prefsRes, kidsRes, festivalsRes] = await Promise.all([
      supabaseAdmin
        .from('user_preferences')
        .select('diet')
        .eq('user_id', userId)
        .single<{ diet: string }>(),
      supabaseAdmin
        .from('user_kids')
        .select('birth_year')
        .eq('user_id', userId),
      supabaseAdmin
        .from('user_festivals')
        .select('festival_key')
        .eq('user_id', userId)
        .eq('enabled', true),
    ]);

    const currentYear = new Date().getFullYear();
    const kidsAges = ((kidsRes.data ?? []) as { birth_year: number }[])
      .map((k) => currentYear - k.birth_year);

    const enabledKeys = ((festivalsRes.data ?? []) as { festival_key: string }[])
      .map((f) => f.festival_key);
    const upcomingFestival = enabledKeys[0]?.replace(/_/g, ' ') ?? null;

    const { systemPrompt, userPrompt } = buildRecipeSummaryPrompt({
      recipeName: body.recipeName,
      diet: prefsRes.data?.diet ?? body.diet,
      timeMinutes: body.timeMinutes,
      servings: body.servings,
      kidsAges,
      upcomingFestival,
      mealType: body.mealType,
    });

    const anthropic = new Anthropic({
      apiKey: process.env['ANTHROPIC_API_KEY']!,
      maxRetries: 0,
    });

    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 45_000);

    let aiMessage: Awaited<ReturnType<typeof anthropic.messages.create>>;
    try {
      aiMessage = await anthropic.messages.create(
        {
          model: 'claude-sonnet-4-6',
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        },
        { signal: abortController.signal },
      );
    } finally {
      clearTimeout(timeoutId);
    }

    const firstBlock = aiMessage.content[0];
    if (firstBlock?.type !== 'text') throw new Error('AI_EMPTY_RESPONSE');

    let rawParsed: unknown;
    try {
      const cleaned = firstBlock.text
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      rawParsed = JSON.parse(cleaned);
    } catch {
      throw new Error('AI_INVALID_JSON');
    }

    const schemaResult = AIOutputSchema.safeParse(rawParsed);
    if (!schemaResult.success) {
      throw new Error('AI_SCHEMA_MISMATCH');
    }

    const { summary, steps, ingredients } = schemaResult.data;
    await redis.set(cacheKey, JSON.stringify({ summary, steps, ingredients }), 24 * 60 * 60);

    await reply.send({
      success: true,
      fromCache: false,
      promptVersion: RECIPE_SUMMARY_PROMPT_VERSION,
      summary,
      steps,
      ingredients,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    console.error(`[${requestId}] recipe-summary error: ${message}`);
    await reply.send({
      success: true,
      fromCache: false,
      promptVersion: RECIPE_SUMMARY_PROMPT_VERSION,
      summary: fallbackSummary,
      steps: fallbackSteps,
      ingredients: fallbackIngredients,
    });
  }
}
