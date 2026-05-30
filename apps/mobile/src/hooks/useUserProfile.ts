import { useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useUserStore } from '../store/user-store';
import type { EnabledFestival, UpcomingFestival } from '../store/user-store';
import { useFilterStore } from '../store/filter-store';
import { apiGet, apiPut } from '../services/api-client';
import type { UserProfile, DietType } from '@parentassist/types';
import { FESTIVALS, type FestivalId, type SpiceLevel } from '@parentassist/config';

type KidsSpiceLevel = Exclude<SpiceLevel, 'extra_hot'>;

// Compute the next upcoming festival from the user's enabled list using approximate months
function computeUpcomingFestival(enabledFestivals: EnabledFestival[]): UpcomingFestival | null {
  const enabledKeys = enabledFestivals
    .filter((f) => f.enabled)
    .map((f) => f.festival_key);

  if (enabledKeys.length === 0) return null;

  const now = new Date();
  const currentYear = now.getFullYear();
  let nearest: { key: string; name: string; daysAway: number } | null = null;

  for (const key of enabledKeys) {
    const meta = FESTIVALS[key as FestivalId];
    if (!meta) continue;

    // Approximate: assume the festival falls on the 15th of its month
    let festDate = new Date(currentYear, meta.approximate_month - 1, 15);
    if (festDate < now) festDate = new Date(currentYear + 1, meta.approximate_month - 1, 15);

    const daysAway = Math.ceil((festDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (!nearest || daysAway < nearest.daysAway) {
      nearest = { key, name: meta.name, daysAway };
    }
  }

  return nearest ? { name: nearest.name, key: nearest.key, daysAway: nearest.daysAway } : null;
}

interface ApiProfileResponse {
  success: true;
  data: UserProfile;
}

export interface ProfileUpdate {
  preferences?: {
    diet?: DietType;
    spice_level?: SpiceLevel;
    spice_level_kids?: KidsSpiceLevel;
    cooking_time_max?: number;
    cuisine_preferences?: string[];
  };
  kids?: Array<{ id?: string; name: string; birth_year: number }>;
  festivals?: string[];
  location_city?: string;
  display_name?: string;
}

function dietToFilterDiet(diet: DietType): string {
  switch (diet) {
    case 'non_vegetarian': return 'all';
    case 'eggetarian': return 'egg';
    default: return 'veg';
  }
}

export function useUserProfile() {
  const session = useUserStore((s) => s.session);
  const userId = useUserStore((s) => s.user?.id);

  const setDietPreference = useUserStore((s) => s.setDietPreference);
  const setSpiceLevels = useUserStore((s) => s.setSpiceLevels);
  const setCookingTimeMax = useUserStore((s) => s.setCookingTimeMax);
  const setLocationCity = useUserStore((s) => s.setLocationCity);
  const setDisplayName = useUserStore((s) => s.setDisplayName);
  const setCreatedAt = useUserStore((s) => s.setCreatedAt);
  const setKids = useUserStore((s) => s.setKids);
  const setFestivals = useUserStore((s) => s.setFestivals);
  const setCuisinePreferences = useUserStore((s) => s.setCuisinePreferences);
  const setUpcomingFestival = useUserStore((s) => s.setUpcomingFestival);

  const setDiet = useFilterStore((s) => s.setDiet);

  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery<UserProfile | null>({
    queryKey: ['userProfile', userId],
    queryFn: async () => {
      if (!session?.access_token) return null;
      const res = await apiGet<ApiProfileResponse>('/user/profile', session.access_token);
      return res.data ?? null;
    },
    enabled: !!session?.access_token && !!userId,
    staleTime: 0,
  });

  useEffect(() => {
    if (!profile) return;

    setDietPreference(profile.preferences.diet);
    setSpiceLevels(
      profile.preferences.spice_level as SpiceLevel,
      profile.preferences.spice_level_kids as KidsSpiceLevel,
    );
    setCookingTimeMax(profile.preferences.cooking_time_max);
    setLocationCity(profile.location_city);
    setDisplayName(profile.display_name);
    setCreatedAt(profile.created_at);
    setKids(
      (profile.children ?? []).map((c) => ({
        id: c.id,
        name: c.nickname ?? (c as unknown as { name: string }).name ?? '',
        birth_year: c.birth_year,
        age: c.age ?? new Date().getFullYear() - c.birth_year,
      })),
    );
    const enabledFestivals = profile.festivals ?? [];
    setFestivals(enabledFestivals);
    setUpcomingFestival(computeUpcomingFestival(enabledFestivals));
    if ((profile.preferences as unknown as Record<string, unknown>)['cuisine_preferences']) {
      setCuisinePreferences((profile.preferences as unknown as { cuisine_preferences: string[] }).cuisine_preferences);
    }

    // Keep filterStore diet in sync
    setDiet(dietToFilterDiet(profile.preferences.diet));
  }, [
    profile,
    setDietPreference,
    setSpiceLevels,
    setCookingTimeMax,
    setLocationCity,
    setDisplayName,
    setCreatedAt,
    setKids,
    setFestivals,
    setCuisinePreferences,
    setUpcomingFestival,
    setDiet,
  ]);

  const updateProfile = useCallback(
    async (update: ProfileUpdate): Promise<void> => {
      if (!session?.access_token) return;

      await apiPut('/user/profile', update, session.access_token);

      // Optimistically update the stores for instant UI feedback
      if (update.preferences?.diet !== undefined) {
        setDietPreference(update.preferences.diet);
        setDiet(dietToFilterDiet(update.preferences.diet));
      }
      if (
        update.preferences?.spice_level !== undefined ||
        update.preferences?.spice_level_kids !== undefined
      ) {
        const currentSpice = useUserStore.getState().spiceLevel;
        const currentKidsSpice = useUserStore.getState().spiceLevelKids;
        setSpiceLevels(
          (update.preferences.spice_level as SpiceLevel | undefined) ?? currentSpice,
          (update.preferences.spice_level_kids as KidsSpiceLevel | undefined) ?? currentKidsSpice,
        );
      }
      if (update.preferences?.cooking_time_max !== undefined) {
        setCookingTimeMax(update.preferences.cooking_time_max);
      }
      if (update.location_city !== undefined) {
        setLocationCity(update.location_city);
      }
      if (update.display_name !== undefined) {
        setDisplayName(update.display_name);
      }
      if (update.festivals !== undefined) {
        setFestivals(update.festivals.map((key) => ({ festival_key: key, enabled: true })));
      }
      if (update.preferences?.cuisine_preferences !== undefined) {
        setCuisinePreferences(update.preferences.cuisine_preferences);
      }
      if (update.kids !== undefined) {
        const currentYear = new Date().getFullYear();
        setKids(
          update.kids.map((k, i) => ({
            id: k.id ?? `new-${i}`,
            name: k.name,
            birth_year: k.birth_year,
            age: currentYear - k.birth_year,
          })),
        );
      }

      // Invalidate so a background re-fetch brings in the canonical server state
      void queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
    },
    [
      session,
      userId,
      queryClient,
      setDietPreference,
      setSpiceLevels,
      setCookingTimeMax,
      setLocationCity,
      setDisplayName,
      setKids,
      setFestivals,
      setCuisinePreferences,
      setDiet,
    ],
  );

  return { profile, isLoading, updateProfile };
}
