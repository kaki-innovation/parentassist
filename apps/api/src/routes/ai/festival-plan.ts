import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { verifyAuth } from '../../middleware/auth.js';
import * as redis from '../../services/redis.js';
import { supabaseAdmin } from '../../services/supabase.js';
import {
  buildFestivalPlannerPrompt,
  FESTIVAL_PLANNER_PROMPT_VERSION,
} from '@parentassist/prompts';
import type { DietType, AustralianCity } from '@parentassist/types';
import type { SpiceLevel, FestivalId } from '@parentassist/config';
import { FESTIVALS, FESTIVAL_IDS } from '@parentassist/config';

// ── Request schema ────────────────────────────────────────────────────────────

const SUPPORTED_FESTIVAL_KEYS = [
  'diwali', 'holi', 'navratri', 'raksha_bandhan', 'ganesh_chaturthi',
  'eid_al_fitr', 'christmas', 'dussehra', 'janmashtami', 'baisakhi',
  'pongal', 'onam', 'ugadi', 'eid_al_adha', 'new_year',
] as const;

const RequestSchema = z.object({
  festivalKey: z.enum(SUPPORTED_FESTIVAL_KEYS),
  regenerate: z.boolean().default(false),
});

// ── AI output schema (mirrors API contract JSON shape) ────────────────────────

const FoodItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  timeMinutes: z.number().int().positive(),
  kidsCanHelp: z.boolean(),
  kidsHelpNote: z.string(),
  allergyNote: z.string(),
  makeAhead: z.boolean(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
});

const KidsActivitySchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  ageMin: z.number().int().min(0),
  ageMax: z.number().int().min(1),
  timeMinutes: z.number().int().positive(),
  supervisionLevel: z.enum(['independent', 'light', 'close', 'adult_only']),
  safetyNote: z.string().min(1),
  materialsNeeded: z.string(),
  culturalConnection: z.string(),
});

const DecorItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  kidFriendly: z.boolean(),
  budget: z.string().min(1),
  whereToFind: z.string().min(1),
  apartmentFriendly: z.boolean(),
});

const ShoppingItemSchema = z.object({
  id: z.string().min(1),
  item: z.string().min(1),
  quantity: z.string().min(1),
  category: z.enum(['pantry', 'produce', 'decor', 'craft']),
  whereToFind: z.string().min(1),
});

const AIOutputSchema = z.object({
  greeting: z.string().min(1),
  culturalNote: z.string().min(1),
  food: z.array(FoodItemSchema).min(1),
  kidsActivities: z.array(KidsActivitySchema).min(1),
  decor: z.array(DecorItemSchema).min(1),
  weekPlan: z.string().min(1),
  shoppingList: z.array(ShoppingItemSchema).min(1),
});

// ── Safety constants ──────────────────────────────────────────────────────────

const MEAT_KEYWORDS = [
  'chicken', 'beef', 'pork', 'lamb', 'fish', 'prawn', 'seafood',
  'mutton', 'goat', 'turkey', 'duck', 'shrimp', 'crab', 'tuna', 'salmon',
  'bacon', 'sausage', 'mince', 'minced meat',
];

const VEGETARIAN_DIETS = new Set(['vegetarian', 'vegan', 'jain', 'eggetarian']);

const FIRE_KEYWORDS = ['fire', 'flame', 'light a candle', 'light a diya', 'burn', 'matches', 'lighter'];
const SMALL_PARTS_KEYWORDS = ['bead', 'sequin', 'small pebble', 'button', 'coin', 'marble'];
const NUT_KEYWORDS = ['cashew', 'kaju', 'almond', 'badam', 'pistachio', 'pista', 'walnut', 'pecan'];

// ── Hardcoded teasers per festival (free tier preview) ────────────────────────

const TEASERS: Partial<Record<typeof SUPPORTED_FESTIVAL_KEYS[number], {
  greeting: string;
  culturalNote: string;
  food: Array<{ name: string }>;
  kidsActivities: Array<{ name: string }>;
  decor: Array<{ name: string }>;
}>> = {
  diwali: {
    greeting: 'Diwali is almost here — your family\'s festival of light 🪔',
    culturalNote: 'Diwali, the Festival of Lights, celebrates the triumph of light over darkness. Families share sweets, light diyas, and perform Lakshmi puja.',
    food: [{ name: 'Besan Ladoo' }, { name: 'Kaju Katli' }, { name: 'Kheer' }, { name: 'Gulab Jamun' }],
    kidsActivities: [{ name: 'Chalk Rangoli' }, { name: 'Decorate Diyas' }, { name: 'Paper Lanterns' }],
    decor: [{ name: 'Marigold Toran' }, { name: 'Diya Clusters' }],
  },
  holi: {
    greeting: 'Holi is coming — get ready for colour and joy! 🎨',
    culturalNote: 'Holi marks the arrival of spring and the victory of good over evil. Families play with natural colours and share festive sweets.',
    food: [{ name: 'Gujiya' }, { name: 'Thandai' }, { name: 'Puran Poli' }, { name: 'Dahi Vada' }],
    kidsActivities: [{ name: 'Natural Colour Making' }, { name: 'Flower Petal Art' }, { name: 'Story of Holika' }],
    decor: [{ name: 'Flower Rangoli' }, { name: 'Coloured Powder Jars' }],
  },
};

function getTeaserForFestival(festivalKey: string): typeof TEASERS[keyof typeof TEASERS] {
  const key = festivalKey as keyof typeof TEASERS;
  if (TEASERS[key]) return TEASERS[key];
  const meta = FESTIVALS[festivalKey as FestivalId];
  return {
    greeting: `${meta?.name ?? festivalKey} is coming up — plan with AI to get the most out of it!`,
    culturalNote: meta?.description ?? 'A beautiful Indian festival to celebrate with family.',
    food: [{ name: 'Festival Sweet' }, { name: 'Festival Savoury' }],
    kidsActivities: [{ name: 'Festival Craft' }, { name: 'Festival Art' }],
    decor: [{ name: 'Festive Decor' }],
  };
}

// ── Fallback plan ─────────────────────────────────────────────────────────────

const DIWALI_FALLBACK = {
  greeting: 'Diwali is almost here — a time of light, sweets, and family 🪔',
  culturalNote: 'Diwali, the Festival of Lights, marks the return of Lord Rama to Ayodhya. Families clean their homes, light diyas, make sweets, and celebrate with loved ones.',
  food: [
    {
      name: 'Besan Ladoo',
      description: 'Roasted chickpea flour balls sweetened with sugar and ghee — a Diwali classic.',
      timeMinutes: 45,
      kidsCanHelp: true,
      kidsHelpNote: 'Kids can help roll the mixture into balls once it has cooled.',
      allergyNote: 'Contains ghee (dairy).',
      makeAhead: true,
      difficulty: 'easy' as const,
    },
    {
      name: 'Kaju Katli',
      description: 'Silky cashew fudge diamonds — the most gifted Diwali sweet.',
      timeMinutes: 30,
      kidsCanHelp: false,
      kidsHelpNote: '',
      allergyNote: 'Contains cashews (tree nuts) — not suitable for nut allergies.',
      makeAhead: true,
      difficulty: 'medium' as const,
    },
    {
      name: 'Kheer',
      description: 'Creamy rice pudding scented with cardamom and saffron — served warm or chilled.',
      timeMinutes: 40,
      kidsCanHelp: true,
      kidsHelpNote: 'Older kids can stir gently as the milk cools; younger kids can add the cardamom.',
      allergyNote: 'Contains dairy (milk).',
      makeAhead: true,
      difficulty: 'easy' as const,
    },
  ],
  kidsActivities: [
    {
      name: 'Chalk Rangoli',
      description: 'Draw a colourful rangoli pattern at the front door using chalk.',
      ageMin: 4,
      ageMax: 12,
      timeMinutes: 30,
      supervisionLevel: 'light' as const,
      safetyNote: 'Use only washable chalk. Supervise near doorstep edges.',
      materialsNeeded: 'Coloured chalk sticks, reference pattern printout',
      culturalConnection: 'Rangoli welcomes Lakshmi into the home during Diwali.',
    },
    {
      name: 'Decorate LED Diyas',
      description: 'Paint and decorate battery-powered LED diya lamps with acrylic paints.',
      ageMin: 3,
      ageMax: 12,
      timeMinutes: 20,
      supervisionLevel: 'close' as const,
      safetyNote: 'Use only LED diyas — never real flame for children. Supervise paint use for under-5s.',
      materialsNeeded: 'Clay or plastic LED diyas, acrylic paints, brushes, newspaper to protect surface',
      culturalConnection: 'Diyas symbolise the light of knowledge dispelling darkness.',
    },
    {
      name: 'Paper Lanterns',
      description: 'Fold and decorate paper lanterns to hang around the home.',
      ageMin: 5,
      ageMax: 12,
      timeMinutes: 25,
      supervisionLevel: 'light' as const,
      safetyNote: 'Use child-safe scissors (ages 5+). Adult handles any tape gun. Keep away from heat sources.',
      materialsNeeded: 'A4 coloured paper, child-safe scissors, double-sided tape, string, glitter glue',
      culturalConnection: 'Lanterns and lights are central to Diwali celebrations across India.',
    },
  ],
  decor: [
    {
      name: 'Marigold Toran',
      description: 'Bright orange marigold garlands hung above the front door to welcome guests.',
      kidFriendly: true,
      budget: 'Under $10',
      whereToFind: 'Indian grocery store or florist',
      apartmentFriendly: true,
    },
    {
      name: 'Fairy Lights — Warm White',
      description: 'String warm-white fairy lights along shelves and windows for a diya-like glow.',
      kidFriendly: true,
      budget: '$10–$20',
      whereToFind: 'Kmart, Big W, or Spotlight',
      apartmentFriendly: true,
    },
  ],
  weekPlan: '3 weeks before: Order specialty ingredients (saffron, edible silver leaf, good quality ghee). Make shopping list.\n\n2 weeks before: Deep-clean and declutter the home (symbolic welcoming of Lakshmi). Buy decor items.\n\n1 week before: Make Kaju Katli and Besan Ladoo — they keep well for 10 days. Prepare craft materials.\n\n2 days before: Buy fresh marigolds. Set up LED diya and lantern craft station for kids.\n\nDay before: Make Kheer. Hang lights and toran. Do rangoli with kids.\n\nDiwali day: Perform Lakshmi puja in the evening. Light LED diyas with kids. Share sweets with neighbours.',
  shoppingList: [
    { id: 'besan-500g', item: 'Besan (chickpea flour)', quantity: '500g', category: 'pantry' as const, whereToFind: 'Indian grocery store' },
    { id: 'cashews-200g', item: 'Cashews (kaju)', quantity: '200g', category: 'pantry' as const, whereToFind: 'Indian grocery store or Woolworths' },
    { id: 'ghee-250g', item: 'Ghee', quantity: '250g', category: 'pantry' as const, whereToFind: 'Indian grocery store or Coles' },
    { id: 'cardamom-1pack', item: 'Cardamom powder', quantity: '1 pack', category: 'pantry' as const, whereToFind: 'Indian grocery store' },
    { id: 'rose-water', item: 'Rose water', quantity: '1 bottle', category: 'pantry' as const, whereToFind: 'Indian grocery store' },
    { id: 'saffron', item: 'Saffron strands', quantity: 'Small pack', category: 'pantry' as const, whereToFind: 'Indian grocery store' },
    { id: 'marigolds-2bunches', item: 'Marigold flowers', quantity: '2 bunches', category: 'produce' as const, whereToFind: 'Florist or Indian grocery store' },
    { id: 'clay-diyas', item: 'Clay/LED diyas', quantity: '12 pack', category: 'decor' as const, whereToFind: 'Indian grocery store or Kmart' },
    { id: 'acrylic-paints', item: 'Acrylic paints (kids)', quantity: '1 set', category: 'craft' as const, whereToFind: 'Kmart or Officeworks' },
    { id: 'chalk-colours', item: 'Coloured chalk', quantity: '1 pack', category: 'craft' as const, whereToFind: 'Kmart or Big W' },
    { id: 'fairy-lights', item: 'Warm white fairy lights', quantity: '2 strings', category: 'decor' as const, whereToFind: 'Kmart or Big W' },
  ],
};

function getFallbackForFestival(festivalKey: string) {
  if (festivalKey === 'diwali') return DIWALI_FALLBACK;
  const meta = FESTIVALS[festivalKey as FestivalId];
  return {
    ...DIWALI_FALLBACK,
    greeting: `${meta?.name ?? festivalKey} is almost here — a time for family and celebration 🎉`,
    culturalNote: meta?.description ?? 'A beautiful Indian festival to celebrate with your family in Australia.',
  };
}

// ── Days calculation ──────────────────────────────────────────────────────────

function computeDaysAway(festivalKey: string): number {
  const FESTIVAL_DATES: Partial<Record<string, string>> = {
    diwali: '2025-10-20', navratri: '2025-10-02', dussehra: '2025-10-02',
    ganesh_chaturthi: '2025-08-27', raksha_bandhan: '2025-08-09', janmashtami: '2025-08-16',
    holi: '2026-03-14', eid_al_fitr: '2026-03-30', baisakhi: '2026-04-13',
    christmas: '2025-12-25', new_year: '2026-01-01', pongal: '2026-01-14',
    onam: '2025-08-26', ugadi: '2026-03-19', eid_al_adha: '2025-06-07',
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dateStr = FESTIVAL_DATES[festivalKey];
  if (!dateStr) return 30;

  let festDate = new Date(dateStr);
  if (festDate < today) festDate.setFullYear(festDate.getFullYear() + 1);
  return Math.max(0, Math.round((festDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

// ── Route registration ────────────────────────────────────────────────────────

export async function registerFestivalPlanRoute(app: FastifyInstance): Promise<void> {
  app.post(
    '/v1/ai/festival-plan',
    { preHandler: [verifyAuth] },
    festivalPlanHandler,
  );
}

// ── Handler ───────────────────────────────────────────────────────────────────

async function festivalPlanHandler(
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

  const { festivalKey, regenerate } = parseResult.data;
  const userId = request.userId;

  try {
    // 1. Check subscription tier
    const { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('tier, status, grace_period_ends_at')
      .eq('user_id', userId)
      .single<{ tier: string; status: string; grace_period_ends_at: string }>();

    const now = new Date();
    const isGrace = sub !== null && new Date(sub.grace_period_ends_at) > now;
    const isPremium =
      sub !== null &&
      ['trial', 'premium', 'family'].includes(sub.tier) &&
      sub.status === 'active';

    const canAccess = isPremium || isGrace;

    if (!canAccess) {
      const festivalMeta = FESTIVALS[festivalKey as FestivalId];
      const daysAway = computeDaysAway(festivalKey);
      const teaser = getTeaserForFestival(festivalKey);

      await reply.code(402).send({
        success: false,
        error: 'subscription_required',
        message: 'Full festival plans require Premium',
        requestId,
        paywall: {
          trigger: 'feature_gate',
          featureName: 'Full festival plan',
          paywallCopy: `${festivalMeta?.name ?? festivalKey} is in ${daysAway} days — unlock your full planning toolkit.`,
        },
        teaser,
      });
      return;
    }

    const cacheKey = `festival-plan:${userId}:${festivalKey}`;

    // 2. Check Redis cache (skip if regenerate=true)
    if (!regenerate) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const payload = JSON.parse(cached) as { plan: unknown; savedPlanId: string };
        await reply.send({
          success: true,
          fromCache: true,
          savedPlanId: payload.savedPlanId,
          promptVersion: FESTIVAL_PLANNER_PROMPT_VERSION,
          plan: payload.plan,
        });
        return;
      }
    }

    // 3. Load full user profile in parallel
    const [profileRes, prefsRes, kidsRes, festivalsRes] = await Promise.all([
      supabaseAdmin
        .from('users')
        .select('display_name, location_city')
        .eq('id', userId)
        .single<{ display_name: string; location_city: string }>(),
      supabaseAdmin
        .from('user_preferences')
        .select('diet, spice_level, spice_level_kids, allergies, cooking_time_max')
        .eq('user_id', userId)
        .single<{ diet: string; spice_level: string; spice_level_kids: string; allergies: string[]; cooking_time_max: number }>(),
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

    const rawName = profileRes.data?.display_name ?? '';
    const city = (profileRes.data?.location_city ?? 'melbourne') as AustralianCity;
    const diet = (prefsRes.data?.diet ?? 'vegetarian') as DietType;
    const spiceLevel = (prefsRes.data?.spice_level ?? 'medium') as SpiceLevel;
    const spiceLevelKids = (prefsRes.data?.spice_level_kids ?? 'mild') as Exclude<SpiceLevel, 'extra_hot'>;
    const allergies: string[] = prefsRes.data?.allergies ?? [];

    const currentYear = new Date().getFullYear();
    const childrenAges = ((kidsRes.data ?? []) as { birth_year: number }[])
      .map((k) => currentYear - k.birth_year);

    const daysAway = computeDaysAway(festivalKey);
    const festivalMeta = FESTIVALS[festivalKey as FestivalId];

    // 4. Sanitise PII — replace names with tokens before sending to Claude
    const tokenId = `user_${userId.slice(0, 8)}`;

    // 5. Build prompt
    const { systemPrompt, userPrompt } = buildFestivalPlannerPrompt({
      user: {
        tokenId,
        diet,
        spice_level: spiceLevel,
        spice_level_kids: spiceLevelKids,
        city,
        children_ages: childrenAges,
        tier: sub?.tier === 'premium' ? 'premium' : sub?.tier === 'family' ? 'family' : 'premium',
      },
      festival: {
        id: festivalKey as FestivalId,
        name: festivalMeta?.name ?? festivalKey,
        daysAway,
        year: currentYear,
      },
    });

    // 6. Call Claude
    const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY']! });

    const aiMessage = await Promise.race([
      anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI_TIMEOUT')), 20_000),
      ),
    ]);

    // 7. Parse and validate AI output
    const firstBlock = aiMessage.content[0];
    if (firstBlock?.type !== 'text') throw new Error('AI_EMPTY_RESPONSE');

    let rawParsed: unknown;
    try {
      rawParsed = JSON.parse(firstBlock.text);
    } catch {
      console.error(`[${requestId}] festival-plan: AI returned invalid JSON`);
      throw new Error('AI_INVALID_JSON');
    }

    const schemaResult = AIOutputSchema.safeParse(rawParsed);
    if (!schemaResult.success) {
      console.error(`[${requestId}] festival-plan: schema validation failed:`, schemaResult.error.message);
      throw new Error('AI_SCHEMA_MISMATCH');
    }

    const validated = schemaResult.data;

    // Diet compliance check — scan the entire validated output (food + shoppingList + descriptions)
    if (VEGETARIAN_DIETS.has(diet)) {
      const fullStr = JSON.stringify(validated).toLowerCase();
      for (const kw of MEAT_KEYWORDS) {
        if (fullStr.includes(kw)) {
          console.error(`[${requestId}] DIET_SAFETY: "${kw}" in festival-plan output for ${diet} user — fallback`);
          throw new Error('DIET_COMPLIANCE_FAIL');
        }
      }
    }

    // Kids safety checks
    for (const activity of validated.kidsActivities) {
      if (!activity.safetyNote || activity.safetyNote.trim().length === 0) {
        console.error(`[${requestId}] SAFETY: empty safetyNote for activity "${activity.name}" — fallback`);
        throw new Error('KIDS_SAFETY_FAIL');
      }

      const actLower = (activity.name + ' ' + activity.description + ' ' + activity.materialsNeeded).toLowerCase();

      // No fire for children under 12
      if (activity.ageMax < 12 && activity.supervisionLevel !== 'adult_only') {
        for (const kw of FIRE_KEYWORDS) {
          if (actLower.includes(kw)) {
            console.error(`[${requestId}] SAFETY: fire keyword "${kw}" in activity for ageMax=${activity.ageMax} — fallback`);
            throw new Error('KIDS_FIRE_SAFETY_FAIL');
          }
        }
      }

      // No small parts for children under 5
      if (activity.ageMin < 5) {
        for (const kw of SMALL_PARTS_KEYWORDS) {
          if (actLower.includes(kw)) {
            console.error(`[${requestId}] SAFETY: small parts keyword "${kw}" for ageMin=${activity.ageMin} — fallback`);
            throw new Error('KIDS_SMALL_PARTS_FAIL');
          }
        }
      }
    }

    // Allergy check — nuts must be flagged when user has nut allergy
    if (allergies.some((a) => ['nuts', 'tree_nuts', 'cashews', 'almonds'].includes(a.toLowerCase()))) {
      for (const food of validated.food) {
        const foodLower = (food.name + ' ' + food.description).toLowerCase();
        const hasNuts = NUT_KEYWORDS.some((kw) => foodLower.includes(kw));
        if (hasNuts && !food.allergyNote) {
          console.error(`[${requestId}] ALLERGY: nut allergy user — missing allergyNote on "${food.name}" — fallback`);
          throw new Error('ALLERGY_NOTE_MISSING');
        }
      }
    }

    // 8. Re-inject PII (none to restore — we only tokenised userId)
    // The prompt uses city/ages but not names, so no token replacement needed.

    // 9. Check affiliate links table
    const plan = { ...validated };
    const shopItemNames = plan.shoppingList.map((s) => s.item.toLowerCase());
    const { data: affiliateRows } = await supabaseAdmin
      .from('affiliate_links')
      .select('ingredient_name, affiliate_url')
      .in('ingredient_name', shopItemNames);

    if (affiliateRows && affiliateRows.length > 0) {
      const affiliateMap = new Map(
        (affiliateRows as { ingredient_name: string; affiliate_url: string }[])
          .map((r) => [r.ingredient_name.toLowerCase(), r.affiliate_url]),
      );
      plan.shoppingList = plan.shoppingList.map((item) => ({
        ...item,
        affiliateLink: affiliateMap.get(item.item.toLowerCase()),
      }));
    }

    // 10. Save to saved_plans table
    const planName = `${festivalMeta?.name ?? festivalKey} ${currentYear} Plan`;
    const { data: savedPlan } = await supabaseAdmin
      .from('saved_plans')
      .insert({
        user_id: userId,
        plan_type: 'festival',
        plan_name: planName,
        festival_key: festivalKey,
        plan_data: plan,
        prompt_version: FESTIVAL_PLANNER_PROMPT_VERSION,
        user_context_snapshot: {
          tokenId,
          diet,
          city,
          children_ages: childrenAges,
        },
      })
      .select('id')
      .single<{ id: string }>();

    const savedPlanId = savedPlan?.id ?? crypto.randomUUID();

    // 11. Cache 4 hours
    await redis.set(cacheKey, JSON.stringify({ plan, savedPlanId }), 4 * 60 * 60);

    // 12. Log to user_history (non-critical)
    void supabaseAdmin.from('user_history').insert({
      user_id: userId,
      content_type: 'festival_plan',
      content_id: savedPlanId,
      content_name: planName,
      action: 'viewed',
      metadata: { festivalKey, fromCache: false, promptVersion: FESTIVAL_PLANNER_PROMPT_VERSION },
    });

    await reply.send({
      success: true,
      fromCache: false,
      savedPlanId,
      promptVersion: FESTIVAL_PLANNER_PROMPT_VERSION,
      plan,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    console.error(`[${requestId}] festival-plan error: ${message}`);

    const fallbackPlan = getFallbackForFestival(festivalKey);
    await reply.code(503).send({
      success: false,
      error: 'ai_unavailable',
      message: 'AI temporarily unavailable — showing curated festival plan',
      requestId,
      fallbackPlan,
    });
  }
}
