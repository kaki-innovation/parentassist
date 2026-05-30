import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { Pinecone } from '@pinecone-database/pinecone';
import { verifyAuth } from '../../middleware/auth.js';
import { createSubscriptionGate, type FallbackSuggestion } from '../../middleware/subscriptionGate.js';
import * as redis from '../../services/redis.js';
import { supabaseAdmin } from '../../services/supabase.js';
import {
  buildMealSuggestionsPrompt,
  MEAL_SUGGESTIONS_PROMPT_VERSION,
} from '@parentassist/prompts';
import type { AnonymisedUserContext, DietType, AustralianCity } from '@parentassist/types';
import type { SpiceLevel } from '@parentassist/config';

// ── Request schema ────────────────────────────────────────────────────────────

const RequestSchema = z.object({
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  mood: z.string().optional(),
  timeFilter: z.enum(['15min', '30min', 'more']).optional(),
  diet: z.enum(['veg', 'non-veg', 'eggs', 'all']).optional(),
  spiceOverride: z.enum(['mild', 'medium', 'hot', 'extra_hot']).optional(),
  count: z.number().int().min(1).max(8).default(4),
  refreshCount: z.number().int().min(0).max(20).default(0),
  regenerate: z.boolean().default(false),
  selectedCuisine: z.string().nullable().optional(),
});

// ── AI output schema ──────────────────────────────────────────────────────────

const SuggestionSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  timeMinutes: z.number().int().positive(),
  servings: z.number().int().positive(),
  diet: z.enum(['veg', 'nonveg', 'vegan', 'egg']),
  difficulty: z.enum(['easy', 'medium']),
  kidsRating: z.enum(['loved', 'liked', 'neutral']),
  mainIngredients: z.array(z.string()),
  allergyNote: z.string(),
  moodTags: z.array(z.string()),
  spiceNote: z.string().min(1),
  spiceAdjustable: z.boolean(),
  whyRecommended: z.string().min(1),
  cuisine: z.string().optional(),
});

const AIOutputSchema = z.object({
  suggestions: z.array(SuggestionSchema).min(1),
  contextNote: z.string().min(1),
});

// ── Meat keywords for diet compliance check ───────────────────────────────────

const EGG_KEYWORDS = ['egg', 'eggs', 'omelette', 'frittata', 'quiche', 'scrambled', 'fried egg', 'boiled egg'];
const MEAT_KEYWORDS = [
  'chicken', 'beef', 'pork', 'lamb', 'fish', 'prawn', 'seafood',
  'mutton', 'goat', 'turkey', 'duck', 'shrimp', 'crab', 'lobster',
  'tuna', 'salmon', 'sardine',
];

const VEGETARIAN_DIETS = new Set(['vegetarian', 'vegan', 'jain']);
const EGG_FREE_DIETS = new Set(['vegetarian', 'vegan', 'jain']);

// ── Hardcoded fallbacks (12 vegetarian, all meal types) ───────────────────────
// Used when Claude API is down, times out, or returns invalid output.

const FALLBACK_SUGGESTIONS: FallbackSuggestion[] = [
  // breakfast (3)
  { name: 'Poha', description: 'Flattened rice with mustard seeds, curry leaves and green peas — done in 15 minutes.', timeMinutes: 15 },
  { name: 'Idli Sambar', description: 'Steamed rice cakes with golden lentil soup — the classic South Indian morning.', timeMinutes: 30 },
  { name: 'Rava Upma', description: 'Semolina porridge with mustard, ginger, and vegetables — warm and comforting.', timeMinutes: 20 },
  // lunch (3)
  { name: 'Dal Tadka Rice', description: 'Yellow lentils tempered with cumin and garlic, served over steamed basmati.', timeMinutes: 30 },
  { name: 'Khichdi', description: 'One-pot rice and lentils cooked together with mild spices — the ultimate comfort dish.', timeMinutes: 25 },
  { name: 'Rajma Chawal', description: 'Slow-cooked kidney bean curry with fluffy rice — a Punjab family staple.', timeMinutes: 40 },
  // dinner (3)
  { name: 'Paneer Butter Masala', description: 'Soft cottage cheese cubes in a rich, creamy tomato sauce — universally loved.', timeMinutes: 35 },
  { name: 'Palak Paneer', description: 'Vibrant spinach gravy with paneer — nutritious and beautifully green.', timeMinutes: 30 },
  { name: 'Aloo Gobi', description: 'Potato and cauliflower stir-fried with turmeric and cumin — simple weeknight dinner.', timeMinutes: 25 },
  // snack (3)
  { name: 'Dhokla', description: 'Steamed chickpea flour cake topped with mustard seed tempering — light and tangy.', timeMinutes: 25 },
  { name: 'Bread Pakora', description: 'Bread dipped in spiced chickpea batter and fried until crisp and golden.', timeMinutes: 20 },
  { name: 'Poha Cutlets', description: 'Crispy potato and flattened rice patties — perfect after-school snack.', timeMinutes: 30 },
];

// ── Route registration ────────────────────────────────────────────────────────

export async function registerMealSuggestionsRoute(app: FastifyInstance): Promise<void> {
  const subscriptionGate = createSubscriptionGate({ fallbackSuggestions: FALLBACK_SUGGESTIONS });

  app.post(
    '/v1/ai/meal-suggestions',
    {
      preHandler: [verifyAuth, subscriptionGate],
    },
    mealSuggestionsHandler,
  );
}

// ── Handler ───────────────────────────────────────────────────────────────────

async function mealSuggestionsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const requestId = crypto.randomUUID();

  // 1. Validate request body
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
  const userId = request.userId;

  try {
    // 2. Load user profile in parallel
    const [profileRes, prefsRes, kidsRes, likedRes, recentRes, dislikedRes] = await Promise.all([
      supabaseAdmin
        .from('users')
        .select('location_city')
        .eq('id', userId)
        .single<{ location_city: string }>(),
      supabaseAdmin
        .from('user_preferences')
        .select('diet, spice_level, spice_level_kids, cuisine_preferences')
        .eq('user_id', userId)
        .single<{ diet: string; spice_level: string; spice_level_kids: string; cuisine_preferences: string[] | null }>(),
      supabaseAdmin
        .from('user_kids')
        .select('birth_year')
        .eq('user_id', userId),
      supabaseAdmin
        .from('user_history')
        .select('content_name')
        .eq('user_id', userId)
        .eq('content_type', 'recipe')
        .eq('action', 'liked')
        .order('created_at', { ascending: false })
        .limit(5),
      supabaseAdmin
        .from('user_history')
        .select('content_name')
        .eq('user_id', userId)
        .eq('content_type', 'meal_suggestion')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(10),
      supabaseAdmin
        .from('user_history')
        .select('content_name')
        .eq('user_id', userId)
        .eq('content_type', 'recipe')
        .eq('action', 'disliked')
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    const city = profileRes.data?.location_city ?? 'Melbourne';
    const profileDiet = (prefsRes.data?.diet ?? 'vegetarian') as DietType;
    const spiceLevel = (prefsRes.data?.spice_level ?? 'medium') as SpiceLevel;
    const cuisinePreferences = prefsRes.data?.cuisine_preferences ?? ['indian'];

    // Client can filter to a stricter diet (e.g. non-veg user filtering to veg).
    // Never allow a client to escalate beyond their profile (e.g. veg user requesting non-veg).
    const clientDietMap: Partial<Record<string, DietType>> = {
      'veg': 'vegetarian',
      'non-veg': 'non_vegetarian',
      'eggs': 'eggetarian',
    };
    const diet: DietType = body.diet
      ? (clientDietMap[body.diet] ?? profileDiet)
      : profileDiet;
    const spiceLevelKids = (prefsRes.data?.spice_level_kids ?? 'mild') as Exclude<SpiceLevel, 'extra_hot'>;

    const currentYear = new Date().getFullYear();
    const kidsAges = ((kidsRes.data ?? []) as { birth_year: number }[])
      .map((k) => currentYear - k.birth_year);

    const likedRecipes = ((likedRes.data ?? []) as { content_name: string }[])
      .map((r) => r.content_name);
    const recentMeals = ((recentRes.data ?? []) as { content_name: string }[])
      .map((r) => r.content_name);
    const dislikedRecipes = ((dislikedRes.data ?? []) as { content_name: string }[])
      .map((r) => r.content_name);

    // 3. Check Redis cache (skip when regenerate=true)
    const today = new Date().toISOString().slice(0, 10);
    const cacheKey = `meal-suggestions:${userId}:${redis.hashKey([
      body.mealType,
      body.mood ?? '',
      body.timeFilter ?? '',
      body.diet ?? '',
      body.spiceOverride ?? '',
      String(body.count),
      today,
      body.selectedCuisine ?? '',
      cuisinePreferences.join(','),
    ])}`;

    if (!body.regenerate) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const payload = JSON.parse(cached) as { suggestions: unknown[]; contextNote: string };
        await reply.send({
          success: true,
          fromCache: true,
          promptVersion: MEAL_SUGGESTIONS_PROMPT_VERSION,
          suggestions: payload.suggestions,
          contextNote: payload.contextNote,
        });
        return;
      }
    }

    // 4. RAG retrieval — skip gracefully until Pinecone is populated (Session 12)
    let ragContext = '';
    try {
      const pinecone = new Pinecone({ apiKey: process.env['PINECONE_API_KEY']! });
      const index = pinecone.index(process.env['PINECONE_INDEX'] ?? 'parentassist-prod');
      const namespace = index.namespace('recipes');
      const dietTag = VEGETARIAN_DIETS.has(diet) ? 'vegetarian' : 'non-veg';
      const cuisineTag = body.selectedCuisine ?? 'Indian';
      const queryText = `${body.mealType} ${cuisineTag} ${dietTag} recipe`;

      // cast: Pinecone inference API uses `data` for text queries (not in base types)
      const queryResponse = await (namespace as unknown as {
        query: (p: { topK: number; data: string; includeMetadata: boolean }) => Promise<{
          matches?: Array<{ metadata?: Record<string, unknown> }>;
        }>;
      }).query({
        topK: 6,
        data: queryText,
        includeMetadata: true,
      });
      if (queryResponse.matches && queryResponse.matches.length > 0) {
        ragContext = queryResponse.matches
          .map((m) => (m.metadata?.['text'] as string) ?? '')
          .filter(Boolean)
          .join('\n\n');
      }
    } catch {
      // Pinecone not configured or index empty — proceed LLM-only
    }

    // 5. Build prompt — strip PII (names replaced by tokenId in AnonymisedUserContext)
    const userContext: AnonymisedUserContext = {
      tokenId: `u_${userId.slice(0, 8)}`,
      diet,
      spice_level: spiceLevel,
      spice_level_kids: spiceLevelKids,
      city: city.toLowerCase() as AustralianCity,
      children_ages: kidsAges,
      tier: 'free',
    };

    const { systemPrompt, userPrompt } = buildMealSuggestionsPrompt({
      user: userContext,
      filters: {
        mealType: body.mealType,
        mood: body.mood,
        timeFilter: body.timeFilter,
        spiceOverride: body.spiceOverride,
        count: body.count,
        refreshCount: body.refreshCount,
        likedRecipes,
        dislikedRecipes,
        recentMeals,
        cuisinePreferences,
        selectedCuisine: body.selectedCuisine ?? null,
      },
      ragContext,
    });

    // 6. Call Claude API — 35s hard timeout, properly cancelled on abort
    const anthropic = new Anthropic({
      apiKey: process.env['ANTHROPIC_API_KEY']!,
      maxRetries: 0,
    });

    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 35_000);

    let aiMessage: Awaited<ReturnType<typeof anthropic.messages.create>>;
    try {
      aiMessage = await anthropic.messages.create(
        {
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 4096,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        },
        { signal: abortController.signal },
      );
    } finally {
      clearTimeout(timeoutId);
    }

    // 7. Validate AI output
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
      console.error(`[${requestId}] AI returned invalid JSON:`, firstBlock.text.slice(0, 500));
      throw new Error('AI_INVALID_JSON');
    }

    const schemaResult = AIOutputSchema.safeParse(rawParsed);
    if (!schemaResult.success) {
      console.error("schema fail:", schemaResult.error.message);
      throw new Error("AI_SCHEMA_MISMATCH");
    }
    const validated = schemaResult.data;

    // Diet compliance: vegetarian/vegan/jain users must never see meat
    if (VEGETARIAN_DIETS.has(diet)) {
      const contentStr = JSON.stringify(validated).toLowerCase();
      for (const keyword of MEAT_KEYWORDS) {
        if (contentStr.includes(keyword)) {
          console.error(
            `[${requestId}] DIET_SAFETY_VIOLATION: "${keyword}" in AI output for ${diet} user — serving fallback`,
          );
          await serveFallback(reply, requestId);
          return;
        }
      }
    }

    // Block egg dishes for strict vegetarians
    if (EGG_FREE_DIETS.has(diet)) {
      const eggWords = ['egg', 'eggs', 'omelette', 'frittata', 'quiche', 'scrambled', 'fried egg'];
      const filtered = validated.suggestions.filter((s) => {
        if (s.diet === 'egg' || s.diet === 'nonveg') return false;
        const nameAndDesc = (s.name + ' ' + s.description + ' ' + s.mainIngredients.join(' ')).toLowerCase();
        const hasEgg = eggWords.some((w) => nameAndDesc.includes(w));
        return !hasEgg;
      });
      if (filtered.length < validated.suggestions.length) {
        validated.suggestions.splice(0, validated.suggestions.length, ...filtered);
      }
    }

    // Attach stable IDs to each suggestion
    const suggestions = validated.suggestions.map((s, i) => ({
      ...s,
      id: `ai-${body.mealType}-${i}-${today}`,
    }));

    // 8. Cache validated response (2h TTL)
    const cachePayload = { suggestions, contextNote: validated.contextNote };
    await redis.set(cacheKey, JSON.stringify(cachePayload), 2 * 60 * 60);

    // 9. Increment daily AI call count (non-critical — don't fail request)
    supabaseAdmin
      .from('subscriptions')
      .update({ daily_ai_calls_used: request.subscriptionCallsUsed + 1 })
      .eq('user_id', userId)
      .then(() => {}, () => {});

    // 10. Log to user_history (non-critical)
    supabaseAdmin
      .from('user_history')
      .insert({
        user_id: userId,
        content_type: 'meal_suggestion',
        content_id: 'ai_generated',
        content_name: `AI ${body.mealType} suggestions`,
        action: 'viewed',
        filters_used: {
          mealType: body.mealType,
          mood: body.mood ?? null,
          timeFilter: body.timeFilter ?? null,
          diet,
          selectedCuisine: body.selectedCuisine ?? null,
          cuisinePreferences,
        },
        metadata: {
          spiceOverride: body.spiceOverride ?? null,
          fromCache: false,
        },
      })
      .then(() => {}, () => {});

    await reply.send({
      success: true,
      fromCache: false,
      promptVersion: MEAL_SUGGESTIONS_PROMPT_VERSION,
      suggestions,
      contextNote: validated.contextNote,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    console.error(`[${requestId}] meal-suggestions error: ${message}`);
    await serveFallback(reply, requestId);
  }
}

async function serveFallback(reply: FastifyReply, requestId: string): Promise<void> {
  await reply.code(503).send({
    success: false,
    error: 'ai_unavailable',
    message: 'AI temporarily unavailable — showing curated suggestions',
    requestId,
    fallbackSuggestions: FALLBACK_SUGGESTIONS,
  });
}
