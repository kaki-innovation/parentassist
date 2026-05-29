import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { verifyAuth } from '../../middleware/auth.js';
import { supabaseAdmin } from '../../services/supabase.js';
import { invalidateUserCache } from '../../services/cacheInvalidation.js';

// ── Zod schemas ───────────────────────────────────────────────────────────────

const DietEnum = z.enum(['vegetarian', 'non_vegetarian', 'eggetarian', 'vegan', 'jain']);
const SpiceLevelEnum = z.enum(['mild', 'medium', 'hot', 'extra_hot']);
const KidsSpiceLevelEnum = z.enum(['mild', 'medium', 'hot']);
const CityEnum = z.enum(['melbourne', 'sydney', 'brisbane', 'perth', 'adelaide', 'canberra', 'other']);

const KidInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(50),
  birth_year: z.number().int().min(2010).max(new Date().getFullYear()),
});

const UpdateProfileSchema = z.object({
  preferences: z.object({
    diet: DietEnum.optional(),
    spice_level: SpiceLevelEnum.optional(),
    spice_level_kids: KidsSpiceLevelEnum.optional(),
    cooking_time_max: z.number().int().refine((v) => [15, 30, 45, 60].includes(v)).optional(),
    cuisine_preferences: z.array(z.string().min(1)).optional(),
  }).optional(),
  kids: z.array(KidInputSchema).optional(),
  festivals: z.array(z.string().min(1)).optional(),
  location_city: z.string().min(1).max(100).optional(),
  display_name: z.string().min(1).max(100).optional(),
});

type _UpdateProfileBody = z.infer<typeof UpdateProfileSchema>;

// ── GET /v1/user/profile ──────────────────────────────────────────────────────

async function handleGetProfile(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const userId = request.userId;

  const [userResult, prefsResult, kidsResult, festivalsResult] = await Promise.all([
    supabaseAdmin
      .from('users')
      .select('id, email, name, avatar_url, location_city, created_at, onboarding_done')
      .eq('id', userId)
      .is('deleted_at', null)
      .single(),
    supabaseAdmin
      .from('user_preferences')
      .select('diet, spice_level, spice_level_kids, cooking_time_max, cuisine_preferences')
      .eq('user_id', userId)
      .single(),
    supabaseAdmin
      .from('user_kids')
      .select('id, name, birth_year')
      .eq('user_id', userId)
      .order('birth_year', { ascending: false }),
    supabaseAdmin
      .from('user_festivals')
      .select('festival_key, enabled')
      .eq('user_id', userId),
  ]);

  if (userResult.error || !userResult.data) {
    await reply.code(404).send({
      success: false,
      error: 'not_found',
      message: 'User profile not found',
    });
    return;
  }

  const currentYear = new Date().getFullYear();
  const kids = (kidsResult.data ?? []).map((k) => ({
    id: k.id as string,
    name: k.name as string,
    birth_year: k.birth_year as number,
    age: currentYear - (k.birth_year as number),
  }));

  const user = userResult.data;
  type PrefsRow = { diet: string; spice_level: string; spice_level_kids: string; cooking_time_max: number; cuisine_preferences: string[] | null };
  const prefs: Partial<PrefsRow> = (prefsResult.data as Partial<PrefsRow> | null) ?? {};

  await reply.send({
    success: true,
    data: {
      id: user.id,
      email: user.email,
      display_name: user.name,
      avatar_url: user.avatar_url ?? null,
      location_city: user.location_city ?? 'melbourne',
      created_at: user.created_at,
      onboarding_done: user.onboarding_done,
      preferences: {
        diet: prefs.diet ?? 'vegetarian',
        spice_level: prefs.spice_level ?? 'medium',
        spice_level_kids: prefs.spice_level_kids ?? 'mild',
        cooking_time_max: prefs.cooking_time_max ?? 30,
        cuisine_preferences: prefs.cuisine_preferences ?? ['indian'],
      },
      children: kids,
      festivals: (festivalsResult.data ?? []).map((f) => ({
        festival_key: f.festival_key,
        enabled: f.enabled,
      })),
    },
  });
}

// ── PUT /v1/user/profile ──────────────────────────────────────────────────────

async function handlePutProfile(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const userId = request.userId;
  const parseResult = UpdateProfileSchema.safeParse(request.body);

  if (!parseResult.success) {
    await reply.code(400).send({
      success: false,
      error: 'validation_error',
      message: parseResult.error.message,
    });
    return;
  }

  const body = parseResult.data;
  const updated: string[] = [];

  try {
    // Update user_preferences
    if (body.preferences) {
      const prefsUpdate: Record<string, unknown> = { user_id: userId, updated_at: new Date().toISOString() };
      if (body.preferences.diet !== undefined) { prefsUpdate['diet'] = body.preferences.diet; updated.push('diet'); }
      if (body.preferences.spice_level !== undefined) { prefsUpdate['spice_level'] = body.preferences.spice_level; updated.push('spice_level'); }
      if (body.preferences.spice_level_kids !== undefined) { prefsUpdate['spice_level_kids'] = body.preferences.spice_level_kids; updated.push('spice_level_kids'); }
      if (body.preferences.cooking_time_max !== undefined) { prefsUpdate['cooking_time_max'] = body.preferences.cooking_time_max; updated.push('cooking_time_max'); }
      if (body.preferences.cuisine_preferences !== undefined) { prefsUpdate['cuisine_preferences'] = body.preferences.cuisine_preferences; updated.push('cuisine_preferences'); }

      if (Object.keys(prefsUpdate).length > 2) {
        const { error: prefsError } = await supabaseAdmin
          .from('user_preferences')
          .upsert(prefsUpdate, { onConflict: 'user_id' });
        if (prefsError) {
          console.error('[profile] PUT user_preferences upsert error:', prefsError);
          throw new Error(`preferences_upsert_failed: ${prefsError.message}`);
        }
      }
    }

    // Update kids — delete + re-insert
    if (body.kids !== undefined) {
      const { error: kidsDeleteError } = await supabaseAdmin.from('user_kids').delete().eq('user_id', userId);
      if (kidsDeleteError) {
        console.error('[profile] PUT user_kids delete error:', kidsDeleteError);
        throw new Error(`kids_delete_failed: ${kidsDeleteError.message}`);
      }
      if (body.kids.length > 0) {
        const { error: kidsInsertError } = await supabaseAdmin.from('user_kids').insert(
          body.kids.map((k) => ({
            user_id: userId,
            name: k.name,
            birth_year: k.birth_year,
          })),
        );
        if (kidsInsertError) {
          console.error('[profile] PUT user_kids insert error:', kidsInsertError);
          throw new Error(`kids_insert_failed: ${kidsInsertError.message}`);
        }
      }
      updated.push('kids');
    }

    // Update festivals — delete + re-insert enabled ones
    if (body.festivals !== undefined) {
      const { error: festDeleteError } = await supabaseAdmin.from('user_festivals').delete().eq('user_id', userId);
      if (festDeleteError) {
        console.error('[profile] PUT user_festivals delete error:', festDeleteError);
        throw new Error(`festivals_delete_failed: ${festDeleteError.message}`);
      }
      if (body.festivals.length > 0) {
        const { error: festInsertError } = await supabaseAdmin.from('user_festivals').insert(
          body.festivals.map((key) => ({
            user_id: userId,
            festival_key: key,
            enabled: true,
          })),
        );
        if (festInsertError) {
          console.error('[profile] PUT user_festivals insert error:', festInsertError);
          throw new Error(`festivals_insert_failed: ${festInsertError.message}`);
        }
      }
      updated.push('festivals');
    }

    // Update location + display name on users table
    const usersUpdate: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.location_city !== undefined) { usersUpdate['location_city'] = body.location_city; updated.push('location_city'); }
    if (body.display_name !== undefined) { usersUpdate['name'] = body.display_name; updated.push('display_name'); }

    if (Object.keys(usersUpdate).length > 1) {
      const { error: usersError } = await supabaseAdmin.from('users').update(usersUpdate).eq('id', userId);
      if (usersError) {
        console.error('[profile] PUT users update error:', usersError);
        throw new Error(`users_update_failed: ${usersError.message}`);
      }
    }

    // Invalidate Redis cache so next AI call uses fresh preferences
    void invalidateUserCache(userId).catch(() => {});

    await reply.send({
      success: true,
      updated,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    console.error('[profile] PUT handler error:', message);
    await reply.code(500).send({
      success: false,
      error: 'server_error',
      message: 'Failed to update profile. Please try again.',
    });
  }
}

// ── Route registration ────────────────────────────────────────────────────────

export async function registerUserProfileRoute(app: FastifyInstance): Promise<void> {
  app.get('/v1/user/profile', { preHandler: verifyAuth }, handleGetProfile);
  app.put('/v1/user/profile', { preHandler: verifyAuth }, handlePutProfile);
}
