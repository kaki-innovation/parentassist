import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { verifyAuth } from '../../middleware/auth.js';
import * as redis from '../../services/redis.js';
import { supabaseAdmin } from '../../services/supabase.js';
import {
  buildKidsActivitiesPrompt,
  KIDS_ACTIVITIES_PROMPT_VERSION,
} from '@parentassist/prompts';
import type { KidsActivitySuggestion, AnonymisedUserContext } from '@parentassist/types';
import type { FestivalId, Tier } from '@parentassist/config';
import { FESTIVALS, FREE_TIER } from '@parentassist/config';

// ── Request schema ─────────────────────────────────────────────────────────────

const RequestSchema = z.object({
  setting: z.enum(['indoor', 'outdoor', 'either']).default('indoor'),
  timeAvailable: z.number().int().min(5).max(180).default(20),
  festivalContext: z.string().optional(),
  activityType: z.enum(['creative', 'quiet_time', 'brain_boost', 'movement', 'festival_fun']).optional(),
  parentContext: z.enum(['while_cooking', 'work_call', 'quick_reset', 'rainy_day', 'before_dinner', 'wind_down']).nullable().optional(),
  ageOverride: z.object({ min: z.number().int().min(0), max: z.number().int().min(0) }).optional(),
  count: z.number().int().min(1).max(12).default(6),
  seenActivityIds: z.array(z.string()).default([]),
  regenerate: z.boolean().default(false),
});

// ── AI output schema ───────────────────────────────────────────────────────────

const ActivitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  ageMin: z.number().int().min(0),
  ageMax: z.number().int().min(0),
  timeMinutes: z.number().int().min(1),
  setting: z.enum(['indoor', 'outdoor', 'either']),
  supervisionLevel: z.enum(['independent', 'light', 'close', 'adult_only']),
  safetyNote: z.string().min(1),
  materialsNeeded: z.string(),
  learningValue: z.string(),
  culturalConnection: z.string().nullable(),
  messLevel: z.enum(['none', 'low', 'medium', 'high']),
  siblingFriendly: z.boolean(),
  costAud: z.string().nullable(),
  festivalTag: z.string().optional(),
  parentInvolvement: z.enum(['solo', 'minimal', 'some_help', 'together']).optional(),
  parentInvolvementNote: z.string().optional(),
  parentTips: z.array(z.string()).optional(),
  whyItWorks: z.string().optional(),
  steps: z.array(z.object({ step: z.number().int(), instruction: z.string().min(1), tip: z.string().optional() })).optional(),
});

// ── Safety validation constants ────────────────────────────────────────────────

const FIRE_PHRASES = [
  'light the diya',
  'lit candle',
  'real flame',
  'fire cracker',
  'sparkler',
  'matchstick',
  'open flame',
  'burning',
  'light a candle',
  'candle flame',
  'diya flame',
  'diwali fire',
  'real fire',
  'actual flame',
];

const SMALL_PARTS_PHRASES = ['small bead', 'tiny piece', 'choking', 'small piece'];

// ── Fallback activities (hardcoded, always pass validation) ───────────────────

const FALLBACK_ACTIVITIES: KidsActivitySuggestion[] = [
  {
    id: 'chalk-rangoli',
    name: 'Chalk Rangoli',
    description:
      'Draw beautiful rangoli patterns on the driveway or footpath using coloured chalk. Kids can copy traditional geometric designs or make their own. Washable in the rain — no clean-up needed!',
    ageMin: 4,
    ageMax: 12,
    timeMinutes: 30,
    setting: 'outdoor',
    supervisionLevel: 'light',
    safetyNote: 'Washable chalk only — non-toxic. Wash hands after use.',
    materialsNeeded: 'Coloured chalk set',
    learningValue: 'Fine motor skills, geometry, cultural patterns, creativity',
    culturalConnection: 'Rangoli is a traditional Indian art form made to welcome guests and celebrate festivals.',
    messLevel: 'low',
    siblingFriendly: true,
    costAud: '$3-5',
    festivalTag: 'diwali',
  },
  {
    id: 'finger-painting',
    name: 'Finger Painting',
    description:
      'Explore colours and textures with hands-on painting using non-toxic washable paint. Kids can create abstract art, prints, or festival-themed artwork. Sensory and creative all at once.',
    ageMin: 3,
    ageMax: 10,
    timeMinutes: 30,
    setting: 'indoor',
    supervisionLevel: 'close',
    safetyNote: 'Non-toxic washable paint only — check label before use. Cover surfaces with newspaper. Wash hands thoroughly after.',
    materialsNeeded: 'Non-toxic washable paint, paper, newspaper to cover surface',
    learningValue: 'Sensory development, colour mixing, creative expression',
    culturalConnection: null,
    messLevel: 'medium',
    siblingFriendly: true,
    costAud: '$5-10',
  },
  {
    id: 'story-making',
    name: 'Story Making',
    description:
      'Take turns making up a story together — one person starts with "once upon a time" and each person adds a sentence. Kids love the unpredictable directions stories take! Encourage Indian folklore characters or festival heroes.',
    ageMin: 5,
    ageMax: 12,
    timeMinutes: 20,
    setting: 'either',
    supervisionLevel: 'independent',
    safetyNote: 'No physical hazards — completely safe for independent play.',
    materialsNeeded: 'None (or paper and pencils to write it down)',
    learningValue: 'Language development, imagination, sequencing, listening skills',
    culturalConnection: 'Indian mythology and folk tales are great inspiration — try stories about Ganesha or Diwali celebrations.',
    messLevel: 'none',
    siblingFriendly: true,
    costAud: null,
  },
  {
    id: 'baking-together',
    name: 'Simple Baking Together',
    description:
      'Bake simple treats together — anzac biscuits, banana muffins, or Indian sweets like ladoo with pre-made dough. Kids can pour, mix, and roll. A great way to practice following instructions and measurements.',
    ageMin: 6,
    ageMax: 12,
    timeMinutes: 45,
    setting: 'indoor',
    supervisionLevel: 'close',
    safetyNote: 'Adult handles all oven, stovetop, and heat tasks. No child near hot surfaces. Adult cuts any ingredients requiring knives.',
    materialsNeeded: 'Ingredients per chosen recipe, mixing bowl, spoon, baking tray',
    learningValue: 'Measurement, following instructions, science of baking, kitchen confidence',
    culturalConnection: 'Making Indian sweets like besan ladoo or coconut barfi connects kids to cultural food traditions.',
    messLevel: 'medium',
    siblingFriendly: true,
    costAud: '$5-15',
  },
  {
    id: 'led-diya-decorating',
    name: 'LED Diya Decorating',
    description:
      'Decorate clay diyas with paint, glitter, and jewels — then place LED tea lights inside. Safe, festive, and creative. Kids feel the joy of Diwali without any fire risk. Display decorated diyas on the windowsill.',
    ageMin: 4,
    ageMax: 12,
    timeMinutes: 40,
    setting: 'indoor',
    supervisionLevel: 'light',
    safetyNote: 'LED tea lights only — no real flames or candles. Non-toxic craft supplies only. Supervise glitter use near eyes.',
    materialsNeeded: 'Plain clay diyas, acrylic paint, craft glue, glitter, stick-on jewels, LED tea lights',
    learningValue: 'Fine motor skills, artistic expression, cultural awareness',
    culturalConnection: 'Diyas are central to Diwali celebrations — decorating them teaches children the meaning and beauty of the festival.',
    messLevel: 'low',
    siblingFriendly: true,
    costAud: '$8-15',
    festivalTag: 'diwali',
  },
  {
    id: 'park-adventure-walk',
    name: 'Park Adventure Walk',
    description:
      'Head to a local park for a nature walk with a simple scavenger hunt. Look for leaves of different shapes, interesting rocks, birds, or insects. Australian parks often have unique wildlife that kids find fascinating.',
    ageMin: 2,
    ageMax: 12,
    timeMinutes: 45,
    setting: 'outdoor',
    supervisionLevel: 'close',
    safetyNote: 'Supervise near play equipment, paths, and water at all times. Do not touch unknown plants or insects. Apply sunscreen before going out.',
    materialsNeeded: 'Comfortable shoes, sunscreen, water bottle, optional: scavenger hunt checklist',
    learningValue: 'Nature awareness, physical exercise, observation skills',
    culturalConnection: null,
    messLevel: 'none',
    siblingFriendly: true,
    costAud: null,
  },
];

const FALLBACK_SIMPLE = FALLBACK_ACTIVITIES.map((a) => ({
  name: a.name,
  description: a.description,
  timeMinutes: a.timeMinutes,
}));

// ── Per-activity supervision correction (runs before validation) ───────────────

function correctActivitySupervision(
  activity: KidsActivitySuggestion,
  requestId: string,
): void {
  const original = activity.supervisionLevel;

  if (activity.ageMin <= 3) {
    // Age ≤ 3: only 'adult_only' or 'close' are acceptable
    if (activity.supervisionLevel === 'independent' || activity.supervisionLevel === 'light') {
      activity.supervisionLevel = 'close';
      console.warn(
        `[${requestId}] SUPERVISION_CORRECTED: "${activity.name}" ageMin=${activity.ageMin} ${original}→close`,
      );
    }
  } else if (activity.ageMin <= 4) {
    // Age 4: 'independent' is not acceptable, promote to 'light'
    if (activity.supervisionLevel === 'independent') {
      activity.supervisionLevel = 'light';
      console.warn(
        `[${requestId}] SUPERVISION_CORRECTED: "${activity.name}" ageMin=${activity.ageMin} independent→light`,
      );
    }
  }
}

// ── Per-activity safety validation ────────────────────────────────────────────

interface ValidationResult {
  valid: boolean;
  reason?: string;
}

function validateSingleActivity(
  activity: KidsActivitySuggestion,
  requestId: string,
): ValidationResult {
  // 1. Required fields check
  if (
    !activity.supervisionLevel ||
    !['independent', 'light', 'close', 'adult_only'].includes(activity.supervisionLevel) ||
    !activity.safetyNote ||
    activity.safetyNote.trim().length === 0 ||
    typeof activity.ageMin !== 'number' ||
    activity.ageMin < 0 ||
    typeof activity.ageMax !== 'number' ||
    activity.ageMax < activity.ageMin
  ) {
    console.error(
      `[${requestId}] SAFETY: "${activity.name}" failed required fields check`,
    );
    return { valid: false, reason: 'missing_required_fields' };
  }

  // 2. Age-supervision consistency (after correctActivitySupervision has run)
  if (activity.ageMin <= 3 && activity.supervisionLevel !== 'adult_only' && activity.supervisionLevel !== 'close') {
    console.error(
      `[${requestId}] SAFETY: "${activity.name}" ageMin=${activity.ageMin} must be adult_only or close`,
    );
    return { valid: false, reason: 'under_4_must_be_adult_only_or_close' };
  }
  if (activity.ageMin <= 4 && activity.supervisionLevel === 'independent') {
    console.error(
      `[${requestId}] SAFETY: "${activity.name}" ageMin=${activity.ageMin} cannot be independent`,
    );
    return { valid: false, reason: 'under_5_cannot_be_independent' };
  }

  // 3. Fire/flame check (all children, enforced for anyone under 12)
  if (activity.ageMin <= 11 || activity.ageMax <= 11) {
    const contentLower = (
      activity.description +
      ' ' +
      activity.materialsNeeded +
      ' ' +
      activity.safetyNote
    ).toLowerCase();
    for (const phrase of FIRE_PHRASES) {
      if (contentLower.includes(phrase)) {
        console.error(
          `[${requestId}] SAFETY_VIOLATION: fire phrase "${phrase}" in "${activity.name}" for ages ${activity.ageMin}-${activity.ageMax}`,
        );
        return { valid: false, reason: `fire_phrase_detected:${phrase}` };
      }
    }
  }

  // 4. Small parts check (children under 5)
  if (activity.ageMin <= 4) {
    const contentLower = (
      activity.description +
      ' ' +
      activity.materialsNeeded
    ).toLowerCase();
    for (const phrase of SMALL_PARTS_PHRASES) {
      if (contentLower.includes(phrase)) {
        console.error(
          `[${requestId}] SAFETY_VIOLATION: small parts phrase "${phrase}" in "${activity.name}" for under-5`,
        );
        return { valid: false, reason: `small_parts_detected:${phrase}` };
      }
    }
  }

  // 5. Sharp items check (children under 8)
  if (activity.ageMin <= 7) {
    const contentLower = activity.description.toLowerCase() + ' ' + activity.materialsNeeded.toLowerCase();
    const hasSharp = contentLower.includes('scissors') || contentLower.includes('knife');
    const safetyMentionsAdult = activity.safetyNote.toLowerCase().includes('adult');
    if (hasSharp && !safetyMentionsAdult) {
      console.error(
        `[${requestId}] SAFETY: "${activity.name}" has sharp items but safetyNote missing adult supervision note`,
      );
      return { valid: false, reason: 'sharp_items_no_adult_note' };
    }
  }

  return { valid: true };
}

// ── Safety reminder generator ──────────────────────────────────────────────────

function buildSafetyReminder(youngestAge: number): string {
  if (youngestAge <= 5) {
    return "Always supervise closely — even activities marked as independent can have unexpected moments with little ones around.";
  }
  if (youngestAge <= 8) {
    return "Light supervision recommended throughout — check in regularly and keep the activity area tidy and safe.";
  }
  return "Have fun! Check in occasionally and make sure the activity space is safe before they start.";
}

// ── Festival helper ────────────────────────────────────────────────────────────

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
    const festMonth = meta.approximate_month;
    let festYear = today.getFullYear();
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

// ── Route registration ─────────────────────────────────────────────────────────

export async function registerKidsActivitiesRoute(app: FastifyInstance): Promise<void> {
  app.post(
    '/v1/ai/kids-activities',
    { preHandler: [verifyAuth] },
    kidsActivitiesHandler,
  );
}

// ── Handler ────────────────────────────────────────────────────────────────────

async function kidsActivitiesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const requestId = crypto.randomUUID();
  const userId = request.userId;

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
  const now = new Date();

  try {
    // 2. Load subscription + user data in parallel
    const [subRes, profileRes, prefsRes, kidsRes, festivalsRes] = await Promise.all([
      supabaseAdmin
        .from('subscriptions')
        .select('tier, status, grace_period_ends_at, daily_ai_calls_used, daily_ai_calls_reset_at')
        .eq('user_id', userId)
        .single<{
          tier: string;
          status: string;
          grace_period_ends_at: string;
          daily_ai_calls_used: number;
          daily_ai_calls_reset_at: string;
        }>(),
      supabaseAdmin
        .from('users')
        .select('location_city')
        .eq('id', userId)
        .single<{ location_city: string }>(),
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
        .from('user_festivals')
        .select('festival_key')
        .eq('user_id', userId)
        .eq('enabled', true),
    ]);

    const sub = subRes.data;
    const isGrace = sub !== null && new Date(sub.grace_period_ends_at) > now;
    const isPremium =
      sub !== null &&
      ['trial', 'premium', 'family'].includes(sub.tier) &&
      sub.status === 'active';

    // 3. Subscription gate (3 calls/day for free tier)
    const FREE_KIDS_LIMIT = 3;
    if (!isPremium && !isGrace && sub) {
      const resetAt = new Date(sub.daily_ai_calls_reset_at);
      const callsUsed = resetAt < now ? 0 : sub.daily_ai_calls_used;

      if (callsUsed >= FREE_KIDS_LIMIT) {
        const safetyReminder = buildSafetyReminder(2);
        await reply.code(402).send({
          success: false,
          error: 'free_tier_limit',
          message: 'Daily activity limit reached',
          requestId,
          paywall: {
            trigger: 'daily_limit',
            callsUsed,
            callsLimit: FREE_KIDS_LIMIT,
            resetsAt: sub.daily_ai_calls_reset_at,
            paywallCopy: `You've used all ${FREE_KIDS_LIMIT} activity suggestions for today. Upgrade to Premium for unlimited ideas.`,
          },
          fallbackActivities: FALLBACK_ACTIVITIES,
          safetyReminder,
        });
        return;
      }
    }

    // 4. Compute age range
    const currentYear = now.getFullYear();
    const kidsData = ((kidsRes.data ?? []) as { birth_year: number }[]);
    const kidsAges = kidsData.map((k) => currentYear - k.birth_year);

    let ageMin: number;
    let ageMax: number;

    if (body.ageOverride) {
      ageMin = body.ageOverride.min;
      ageMax = body.ageOverride.max;
    } else if (kidsAges.length > 0) {
      ageMin = Math.min(...kidsAges);
      ageMax = Math.max(...kidsAges);
    } else {
      ageMin = 3;
      ageMax = 10;
    }

    // 5. Check Redis cache
    const festivalKey = body.festivalContext ?? '';
    const activityKey = body.activityType ?? '';
    const contextKey = body.parentContext ?? '';
    const cacheKey = `kids-activities:${userId}:${ageMin}:${ageMax}:${body.timeAvailable}:${activityKey}:${contextKey}:${festivalKey}`;
    const CACHE_TTL = 2 * 60 * 60; // 2 hours

    if (!body.regenerate) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const payload = JSON.parse(cached) as {
          activities: KidsActivitySuggestion[];
          safetyReminder: string;
        };
        await reply.send({
          success: true,
          fromCache: true,
          promptVersion: KIDS_ACTIVITIES_PROMPT_VERSION,
          activities: payload.activities,
          safetyReminder: payload.safetyReminder,
        });
        return;
      }
    }

    // 6. RAG retrieval — gracefully skip if unavailable
    let ragContext = '';
    try {
      const pineconeApiKey = process.env['PINECONE_API_KEY'];
      const pineconeIndex = process.env['PINECONE_INDEX'];
      if (pineconeApiKey && pineconeIndex) {
        // Pinecone query would go here — skipping gracefully for now
        ragContext = '';
      }
    } catch {
      ragContext = '';
    }

    // 7. Get upcoming festival for context
    const enabledFestivalKeys = ((festivalsRes.data ?? []) as { festival_key: string }[])
      .map((f) => f.festival_key);
    const upcomingFestival = computeUpcomingFestival(enabledFestivalKeys);

    const festivalContext =
      body.festivalContext ??
      (upcomingFestival && upcomingFestival.daysAway <= 30
        ? upcomingFestival.name
        : null);

    const city = (profileRes.data?.location_city ?? 'melbourne') as AnonymisedUserContext['city'];
    const tier = (sub?.tier ?? 'free') as Tier;
    const diet = (prefsRes.data?.diet ?? 'vegetarian') as AnonymisedUserContext['diet'];
    const spiceLevel = (prefsRes.data?.spice_level ?? 'medium') as AnonymisedUserContext['spice_level'];
    const spiceLevelKids = (prefsRes.data?.spice_level_kids ?? 'mild') as AnonymisedUserContext['spice_level_kids'];

    // 8. Build prompt and call Claude
    const { systemPrompt, userPrompt } = buildKidsActivitiesPrompt({
      user: {
        tokenId: userId.slice(0, 8),
        diet,
        spice_level: spiceLevel,
        spice_level_kids: spiceLevelKids,
        city,
        children_ages: kidsAges,
        tier,
      },
      ageMin,
      ageMax,
      activityType: body.activityType ?? null,
      parentContext: body.parentContext ?? null,
      timeAvailable: body.timeAvailable,
      count: body.count,
      festivalContext,
      seenActivityIds: body.seenActivityIds,
      ragContext,
    });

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

    // 9. Parse AI output
    const firstBlock = aiMessage.content[0];
    if (firstBlock?.type !== 'text') throw new Error('AI_EMPTY_RESPONSE');

    let rawParsed: unknown;
    try {
      const cleaned = firstBlock.text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
      rawParsed = JSON.parse(cleaned);
    } catch {
      console.error(`[${requestId}] kids-activities: AI returned invalid JSON`);
      throw new Error('AI_INVALID_JSON');
    }

    if (!Array.isArray(rawParsed)) {
      console.error(`[${requestId}] kids-activities: AI response is not an array`);
      throw new Error('AI_NOT_ARRAY');
    }

    // 10. Validate and filter activities
    const validActivities: KidsActivitySuggestion[] = [];
    let failCount = 0;

    for (const rawItem of rawParsed) {
      const schemaResult = ActivitySchema.safeParse(rawItem);
      if (!schemaResult.success) {
        console.error(
          `[${requestId}] kids-activities: schema validation failed for activity:`,
          schemaResult.error.message,
        );
        failCount++;

        if (failCount > 2) break;
        const fallback = FALLBACK_ACTIVITIES[failCount - 1];
        if (fallback) validActivities.push(fallback);
        continue;
      }

      const activity = schemaResult.data as KidsActivitySuggestion;
      correctActivitySupervision(activity, requestId);
      const safetyCheck = validateSingleActivity(activity, requestId);

      if (!safetyCheck.valid) {
        failCount++;
        console.error(
          `[${requestId}] SAFETY_FAIL: activity "${activity.name}" reason=${safetyCheck.reason}`,
        );

        // Replace with a fallback, corrected for the requested age range
        const fallbackIndex = (failCount - 1) % FALLBACK_ACTIVITIES.length;
        const fallbackSource = FALLBACK_ACTIVITIES[fallbackIndex];
        if (fallbackSource) {
          const fallback = { ...fallbackSource };
          correctActivitySupervision(fallback, requestId);
          validActivities.push(fallback);
        }
      } else {
        validActivities.push(activity);
      }
    }

    // If more than 2 failures, serve entire fallback set (with supervision corrected for requested age)
    if (failCount > 2) {
      console.error(
        `[${requestId}] SAFETY_ALERT: High failure rate (${failCount}) in kids-activities — serving full fallback`,
      );
      const safetyReminder = buildSafetyReminder(ageMin);
      const correctedFallbacks = FALLBACK_ACTIVITIES.slice(0, body.count).map((a) => {
        const copy = { ...a };
        correctActivitySupervision(copy, requestId);
        return copy;
      });
      await reply.send({
        success: true,
        fromCache: false,
        promptVersion: KIDS_ACTIVITIES_PROMPT_VERSION,
        activities: correctedFallbacks,
        safetyReminder,
      });
      return;
    }

    // 11. Build safety reminder
    const safetyReminder = buildSafetyReminder(ageMin);

    // 12. Cache validated response
    const cachePayload = { activities: validActivities, safetyReminder };
    void redis.set(cacheKey, JSON.stringify(cachePayload), CACHE_TTL);

    // 13. Log to user_history (fire-and-forget)
    void supabaseAdmin.from('user_history').insert({
      user_id: userId,
      content_type: 'activity',
      content_id: 'ai_generated',
      content_name: `Kids activities ${body.setting} ${ageMin}-${ageMax}yr`,
      action: 'viewed',
      metadata: {
        ageRange: { min: ageMin, max: ageMax },
        setting: body.setting,
        timeAvailable: body.timeAvailable,
        festivalContext,
      },
    });

    await reply.send({
      success: true,
      fromCache: false,
      promptVersion: KIDS_ACTIVITIES_PROMPT_VERSION,
      activities: validActivities,
      safetyReminder,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    console.error(`[${requestId}] kids-activities error: ${message}`);

    const safetyReminder = buildSafetyReminder(3);
    await reply.code(503).send({
      success: false,
      error: 'ai_unavailable',
      message: 'AI temporarily unavailable — showing activity ideas',
      requestId,
      fallbackActivities: FALLBACK_ACTIVITIES,
      safetyReminder,
    });
  }
}
