import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useUserStore } from '../store/user-store';
import type { DietType } from '@parentassist/types';

export type KidsAgeGroup = '2-4' | '5-7' | '8-10' | 'mixed';
export type CookingTime = 'under_30' | 'more_time';
export type SpiceLevel = 'mild' | 'medium' | 'hot' | 'extra_hot';
export type KidsSpiceLevel = 'mild' | 'medium' | 'hot';

export const FESTIVAL_OPTIONS = [
  { key: 'diwali',            label: 'Diwali 🪔' },
  { key: 'holi',              label: 'Holi 🎨' },
  { key: 'navratri',          label: 'Navratri 💃' },
  { key: 'ganesh_chaturthi',  label: 'Ganesh Chaturthi 🐘' },
  { key: 'raksha_bandhan',    label: 'Raksha Bandhan 🧵' },
  { key: 'janmashtami',       label: 'Janmashtami 🦚' },
  { key: 'onam',              label: 'Onam 🌸' },
  { key: 'pongal',            label: 'Pongal 🍚' },
  { key: 'baisakhi',          label: 'Baisakhi 🌾' },
  { key: 'durga_puja',        label: 'Durga Puja 🌺' },
  { key: 'ugadi',             label: 'Ugadi 🥭' },
  { key: 'makar_sankranti',   label: 'Makar Sankranti 🪁' },
  { key: 'eid_al_fitr',       label: 'Eid al-Fitr 🌙' },
  { key: 'eid_al_adha',       label: 'Eid al-Adha 🕌' },
  { key: 'christmas',         label: 'Christmas 🎄' },
  { key: 'easter',            label: 'Easter 🐣' },
  { key: 'lunar_new_year',    label: 'Lunar New Year 🏮' },
  { key: 'halloween',         label: 'Halloween 🎃' },
] as const;

export function useOnboarding() {
  const user = useUserStore((s) => s.user);
  const setOnboardingDone = useUserStore((s) => s.setOnboardingDone);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveCuisines = useCallback(async (cuisines: string[]) => {
    if (!user) return;
    const toSave = cuisines.length > 0 ? cuisines : ['indian'];
    await supabase.from('user_preferences').upsert(
      { user_id: user.id, cuisine_preferences: toSave },
      { onConflict: 'user_id' },
    );
    await supabase.from('users').update({ onboarding_step: 1 }).eq('id', user.id);
  }, [user]);

  const saveDietAndSpice = useCallback(async (
    diet: DietType,
    spiceLevel: SpiceLevel,
    spiceLevelKids: KidsSpiceLevel,
  ) => {
    if (!user) return;
    await supabase.from('user_preferences').upsert({
      user_id: user.id,
      diet,
      spice_level: spiceLevel,
      spice_level_kids: spiceLevelKids,
    }, { onConflict: 'user_id' });
    await supabase.from('users').update({ onboarding_step: 2 }).eq('id', user.id);
  }, [user]);

  const saveKidsAndCooking = useCallback(async (
    ageGroups: KidsAgeGroup[],
    cookingTime: CookingTime,
  ) => {
    if (!user) return;
    const currentYear = new Date().getFullYear();
    const ageGroupToYear: Record<KidsAgeGroup, number> = {
      '2-4': currentYear - 3,
      '5-7': currentYear - 6,
      '8-10': currentYear - 9,
      'mixed': currentYear - 5,
    };

    await supabase.from('user_kids').delete().eq('user_id', user.id);
    if (ageGroups.length > 0) {
      const kidsRows = ageGroups.map((group, idx) => ({
        user_id: user.id,
        name: `Child ${idx + 1}`,
        birth_year: ageGroupToYear[group],
      }));
      await supabase.from('user_kids').insert(kidsRows);
    }

    const maxMinutes = cookingTime === 'under_30' ? 30 : 60;
    await supabase.from('user_preferences').upsert(
      { user_id: user.id, cooking_time_max: maxMinutes },
      { onConflict: 'user_id' },
    );
    await supabase.from('users').update({ onboarding_step: 3 }).eq('id', user.id);
  }, [user]);

  const saveFestivalsAndComplete = useCallback(async (festivals: string[]) => {
    if (!user) return;
    setIsSaving(true);
    setError(null);
    try {
      await supabase.from('user_festivals').delete().eq('user_id', user.id);
      if (festivals.length > 0) {
        const rows = festivals.map((key) => ({
          user_id: user.id,
          festival_key: key,
          enabled: true,
        }));
        await supabase.from('user_festivals').insert(rows);
      }
      await supabase.from('users').update({
        onboarding_done: true,
        onboarding_step: 5,
      }).eq('id', user.id);
      setOnboardingDone(true);
    } catch (err) {
      setError('Failed to save. Please try again.');
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, [user, setOnboardingDone]);

  const loadOnboardingStatus = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    const { data } = await supabase
      .from('users')
      .select('onboarding_done')
      .eq('id', user.id)
      .single();
    const done = data?.onboarding_done ?? false;
    setOnboardingDone(done);
    return done;
  }, [user, setOnboardingDone]);

  return {
    saveCuisines,
    saveDietAndSpice,
    saveKidsAndCooking,
    saveFestivalsAndComplete,
    loadOnboardingStatus,
    isSaving,
    error,
  };
}
