import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { verifyAuth } from '../../middleware/auth.js';
import * as redis from '../../services/redis.js';
import { supabaseAdmin } from '../../services/supabase.js';
import {
  buildDayFlowPrompt,
  DAY_FLOW_PROMPT_VERSION,
} from '@parentassist/prompts';
import type { DietType, AustralianCity } from '@parentassist/types';
import type { SpiceLevel, FestivalId } from '@parentassist/config';
import { FESTIVALS } from '@parentassist/config';

// ── Request schema ────────────────────────────────────────────────────────────

const RequestSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  regenerate: z.boolean().default(false),
});

// ── AI output schema (mirrors prompt JSON shape) ──────────────────────────────

const SlotBaseSchema = z.object({
  emoji: z.string().min(1),
  title: z.string().min(1),
  hint: z.string().min(1),
});

const AIOutputSchema = z.object({
  greeting: z.string().min(1),
  aiNudge: z.string().min(1),
  morning: SlotBaseSchema.extend({
    mealSuggestion: z.string().nullable(),
  }),
  afternoon: SlotBaseSchema.extend({
    activitySuggestion: z.string().nullable(),
  }),
  evening: SlotBaseSchema.extend({
    mealSuggestion: z.string().nullable(),
  }),
  festivalMoment: z.string().nullable(),
  tomorrowPeek: z.string().nullable(),
});

// ── Pressure language check ───────────────────────────────────────────────────

const PRESSURE_PHRASES = ['you must', 'you have to', "don't forget", 'make sure you', 'urgent'];

function hasPressureLanguage(text: string): boolean {
  const lower = text.toLowerCase();
  return PRESSURE_PHRASES.some((p) => lower.includes(p));
}

// ── Meat keywords for diet compliance ────────────────────────────────────────

const MEAT_KEYWORDS = [
  'chicken', 'beef', 'pork', 'lamb', 'fish', 'prawn', 'seafood',
  'mutton', 'goat', 'turkey', 'duck', 'shrimp', 'crab', 'tuna', 'salmon',
];
const VEGETARIAN_DIETS = new Set(['vegetarian', 'vegan', 'jain', 'eggetarian']);

// ── Fallback day flow ─────────────────────────────────────────────────────────

const FALLBACK_DAY_FLOW = {
  greeting: 'A gentle day ahead 🌸',
  aiNudge: 'A gentle day ahead 🌸',
  morning: {
    emoji: '☕',
    title: 'Start with something warm',
    hint: 'Upma · Poha · Chai',
    mealSuggestion: 'Poha',
    mealSuggestionId: null,
  },
  afternoon: {
    emoji: '🎨',
    title: 'Kids\' activity',
    hint: 'Chalk Rangoli · 30 min',
    activitySuggestion: 'Chalk Rangoli',
    activitySuggestionId: null,
  },
  evening: {
    emoji: '🍲',
    title: 'Easy dinner, sorted',
    hint: 'Dal Tadka · 25 min',
    mealSuggestion: 'Dal Tadka',
    mealSuggestionId: null,
  },
  festivalMoment: null,
  tomorrowPeek: null,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function secondsUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date();
  midnight.setDate(midnight.getDate() + 1);
  midnight.setHours(0, 0, 0, 0);
  return Math.max(60, Math.round((midnight.getTime() - now.getTime()) / 1000));
}

function getDayOfWeek(date: Date): string {
  return date.toLocaleDateString('en-AU', { weekday: 'long' });
}

function isWeekday(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

function computeUpcomingFestival(
  enabledKeys: string[],
): { name: string; daysAway: number } | null {
  const today = new Date();
  const todayMonth = today.getMonth() + 1;
  const todayDay = today.getDate();
  let nearest: { name: string; daysAway: number } | null = null;

  for (const key of enabledKeys) {
    const meta = FESTIVALS[key as FestivalId];
    if (!meta) continue;

    let festMonth = meta.approximate_month;
    let festYear = today.getFullYear();

    // If the festival's approximate month has passed (beyond mid-month), use next year
    if (festMonth < todayMonth || (festMonth === todayMonth && todayDay > 20)) {
      festYear++;
    }

    const festDate = new Date(festYear, festMonth - 1, 15);
    const daysAway = Math.round(
      (festDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysAway >= 0 && (!nearest || daysAway < nearest.daysAway)) {
      nearest = { name: meta.name, daysAway };
    }
  }

  return nearest;
}

// ── Route registration ────────────────────────────────────────────────────────

export async function registerDayFlowRoute(app: FastifyInstance): Promise<void> {
  app.post(
    '/v1/ai/day-flow',
    { preHandler: [verifyAuth] },
    dayFlowHandler,
  );
}

// ── Handler ───────────────────────────────────────────────────────────────────

async function dayFlowHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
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
  const userId = request.userId;
  const today = new Date();
  const targetDate = body.date ?? today.toISOString().slice(0, 10);
  const cacheKey = `day-flow:${userId}:${targetDate}`;

  try {
    // 1. Load subscription tier to decide cache/regenerate behaviour
    const { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('tier, status, grace_period_ends_at')
      .eq('user_id', userId)
      .single<{ tier: string; status: string; grace_period_ends_at: string }>();

    const isPremium =
      sub !== null &&
      ['trial', 'premium', 'family'].includes(sub.tier) &&
      sub.status === 'active';
    const isGrace = sub !== null && new Date(sub.grace_period_ends_at) > today;

    // Free users cannot bypass the cache (regenerate is premium-only)
    const allowRegenerate = body.regenerate && (isPremium || isGrace);

    // 2. Check Redis cache
    if (!allowRegenerate) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const payload = JSON.parse(cached) as typeof FALLBACK_DAY_FLOW;
        await reply.send({
          success: true,
          fromCache: true,
          promptVersion: DAY_FLOW_PROMPT_VERSION,
          dayFlow: payload,
          generatedAt: targetDate,
        });
        return;
      }
    }

    // 3. Load user profile in parallel
    const [profileRes, prefsRes, kidsRes, likedRes, festivalsRes] = await Promise.all([
      supabaseAdmin
        .from('users')
        .select('display_name, location_city')
        .eq('id', userId)
        .single<{ display_name: string; location_city: string }>(),
      supabaseAdmin
        .from('user_preferences')
        .select('diet, spice_level, spice_level_kids')
        .eq('user_id', userId)
        .single<{ diet: string; spice_level: string; spice_level_kids: string }>(),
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
        .from('user_festivals')
        .select('festival_key')
        .eq('user_id', userId)
        .eq('enabled', true),
    ]);

    // Extract profile fields
    const rawName = profileRes.data?.display_name ?? '';
    const firstName = rawName.split(' ')[0] ?? 'there';
    const city = (profileRes.data?.location_city ?? 'melbourne') as AustralianCity;
    const diet = (prefsRes.data?.diet ?? 'vegetarian') as DietType;
    const spiceLevel = (prefsRes.data?.spice_level ?? 'medium') as SpiceLevel;
    const spiceLevelKids = (prefsRes.data?.spice_level_kids ?? 'mild') as Exclude<SpiceLevel, 'extra_hot'>;

    const currentYear = new Date().getFullYear();
    const childrenAges = ((kidsRes.data ?? []) as { birth_year: number }[])
      .map((k) => currentYear - k.birth_year);
    const likedRecipes = ((likedRes.data ?? []) as { content_name: string }[])
      .map((r) => r.content_name);
    const enabledFestivalKeys = ((festivalsRes.data ?? []) as { festival_key: string }[])
      .map((f) => f.festival_key);

    // 4. Compute today's context
    const dateObj = new Date(`${targetDate}T12:00:00`);
    const dayOfWeek = getDayOfWeek(dateObj);
    const isSchoolDay = isWeekday(dateObj);
    const upcomingFestival = computeUpcomingFestival(enabledFestivalKeys);

    // 5. Build and call Claude
    const { systemPrompt, userPrompt } = buildDayFlowPrompt({
      firstName,
      diet,
      spiceLevel,
      spiceLevelKids,
      city,
      childrenAges,
      likedRecipes,
      today: {
        date: targetDate,
        dayOfWeek,
        isSchoolDay,
        weather: null,
      },
      upcomingFestival,
    });

    const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY']! });

    const aiMessage = await Promise.race([
      anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI_TIMEOUT')), 12_000),
      ),
    ]);

    // 6. Validate output
    const firstBlock = aiMessage.content[0];
    if (firstBlock?.type !== 'text') throw new Error('AI_EMPTY_RESPONSE');

    let rawParsed: unknown;
    try {
      rawParsed = JSON.parse(firstBlock.text);
    } catch {
      console.error(`[${requestId}] day-flow: AI returned invalid JSON`);
      throw new Error('AI_INVALID_JSON');
    }

    const schemaResult = AIOutputSchema.safeParse(rawParsed);
    if (!schemaResult.success) {
      console.error(`[${requestId}] day-flow: schema validation failed:`, schemaResult.error.message);
      throw new Error('AI_SCHEMA_MISMATCH');
    }

    const validated = schemaResult.data;

    // Diet compliance check
    if (VEGETARIAN_DIETS.has(diet)) {
      const contentStr = JSON.stringify(validated).toLowerCase();
      for (const kw of MEAT_KEYWORDS) {
        if (contentStr.includes(kw)) {
          console.error(`[${requestId}] DIET_SAFETY: "${kw}" in day-flow output for ${diet} user — fallback`);
          await serveFallback(reply, requestId);
          return;
        }
      }
    }

    // Pressure language check
    const allText = [
      validated.greeting,
      validated.aiNudge,
      validated.morning.title,
      validated.morning.hint,
      validated.afternoon.title,
      validated.afternoon.hint,
      validated.evening.title,
      validated.evening.hint,
      validated.festivalMoment ?? '',
      validated.tomorrowPeek ?? '',
    ].join(' ');

    if (hasPressureLanguage(allText)) {
      console.error(`[${requestId}] day-flow: pressure language detected — fallback`);
      throw new Error('AI_PRESSURE_LANGUAGE');
    }

    // Festival moment must be present when festival is within 21 days
    if (upcomingFestival && upcomingFestival.daysAway <= 21 && !validated.festivalMoment) {
      console.error(`[${requestId}] day-flow: missing festivalMoment within 21 days — fallback`);
      throw new Error('AI_MISSING_FESTIVAL_MOMENT');
    }

    // 7. Build response payload
    const dayFlow = {
      greeting: validated.greeting,
      aiNudge: validated.aiNudge,
      morning: {
        emoji: validated.morning.emoji,
        title: validated.morning.title,
        hint: validated.morning.hint,
        mealSuggestion: validated.morning.mealSuggestion,
        mealSuggestionId: null,
      },
      afternoon: {
        emoji: validated.afternoon.emoji,
        title: validated.afternoon.title,
        hint: validated.afternoon.hint,
        activitySuggestion: validated.afternoon.activitySuggestion,
        activitySuggestionId: null,
      },
      evening: {
        emoji: validated.evening.emoji,
        title: validated.evening.title,
        hint: validated.evening.hint,
        mealSuggestion: validated.evening.mealSuggestion,
        mealSuggestionId: null,
      },
      festivalMoment: validated.festivalMoment,
      tomorrowPeek: validated.tomorrowPeek,
    };

    // 8. Cache until midnight
    await redis.set(cacheKey, JSON.stringify(dayFlow), secondsUntilMidnight());

    // 9. Log to user_history (non-critical)
    void supabaseAdmin
      .from('user_history')
      .insert({
        user_id: userId,
        content_type: 'day_flow',
        content_id: 'ai_generated',
        content_name: `Day flow ${targetDate}`,
        action: 'viewed',
        metadata: { date: targetDate, fromCache: false },
      });

    await reply.send({
      success: true,
      fromCache: false,
      promptVersion: DAY_FLOW_PROMPT_VERSION,
      dayFlow,
      generatedAt: targetDate,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    console.error(`[${requestId}] day-flow error: ${message}`);
    await serveFallback(reply, requestId);
  }
}

async function serveFallback(reply: FastifyReply, requestId: string): Promise<void> {
  await reply.code(503).send({
    success: false,
    error: 'ai_unavailable',
    message: 'AI temporarily unavailable — showing default day flow',
    requestId,
    fallbackDayFlow: FALLBACK_DAY_FLOW,
  });
}
