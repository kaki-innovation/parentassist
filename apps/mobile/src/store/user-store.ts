import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import type { DietType } from '@parentassist/types';
import type { SpiceLevel } from '@parentassist/config';

type KidsSpiceLevel = Exclude<SpiceLevel, 'extra_hot'>;

export interface UpcomingFestival {
  name: string;
  key: string;
  daysAway: number;
}

export interface KidProfile {
  id: string;
  name: string;
  birth_year: number;
  age: number;
}

export interface EnabledFestival {
  festival_key: string;
  enabled: boolean;
}

interface UserState {
  session: Session | null;
  user: User | null;
  onboardingDone: boolean;
  isLoading: boolean;

  // Preferences
  dietPreference: DietType | null;
  spiceLevel: SpiceLevel | null;
  spiceLevelKids: KidsSpiceLevel | null;
  cookingTimeMax: number;
  locationCity: string;

  // Profile
  displayName: string | null;
  createdAt: string | null;

  // Relational data
  kids: KidProfile[];
  festivals: EnabledFestival[];
  cuisinePreferences: string[];

  upcomingFestival: UpcomingFestival | null;

  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setOnboardingDone: (done: boolean) => void;
  setLoading: (loading: boolean) => void;
  setDietPreference: (diet: DietType | null) => void;
  setSpiceLevels: (spice: SpiceLevel | null, kidsSpice: KidsSpiceLevel | null) => void;
  setCookingTimeMax: (minutes: number) => void;
  setLocationCity: (city: string) => void;
  setDisplayName: (name: string | null) => void;
  setCreatedAt: (date: string | null) => void;
  setKids: (kids: KidProfile[]) => void;
  setFestivals: (festivals: EnabledFestival[]) => void;
  setCuisinePreferences: (cuisines: string[]) => void;
  setUpcomingFestival: (festival: UpcomingFestival | null) => void;
  reset: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  session: null,
  user: null,
  onboardingDone: false,
  isLoading: true,
  dietPreference: null,
  spiceLevel: null,
  spiceLevelKids: null,
  cookingTimeMax: 30,
  locationCity: 'melbourne',
  displayName: null,
  createdAt: null,
  kids: [],
  festivals: [],
  cuisinePreferences: ['indian'],
  upcomingFestival: null,

  setSession: (session) => set({ session, user: session?.user ?? null }),
  setUser: (user) => set({ user }),
  setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
  setLoading: (isLoading) => set({ isLoading }),
  setDietPreference: (dietPreference) => set({ dietPreference }),
  setSpiceLevels: (spiceLevel, spiceLevelKids) => set({ spiceLevel, spiceLevelKids }),
  setCookingTimeMax: (cookingTimeMax) => set({ cookingTimeMax }),
  setLocationCity: (locationCity) => set({ locationCity }),
  setDisplayName: (displayName) => set({ displayName }),
  setCreatedAt: (createdAt) => set({ createdAt }),
  setKids: (kids) => set({ kids }),
  setFestivals: (festivals) => set({ festivals }),
  setCuisinePreferences: (cuisinePreferences) => set({ cuisinePreferences }),
  setUpcomingFestival: (upcomingFestival) => set({ upcomingFestival }),

  reset: () =>
    set({
      session: null,
      user: null,
      onboardingDone: false,
      dietPreference: null,
      spiceLevel: null,
      spiceLevelKids: null,
      cookingTimeMax: 30,
      locationCity: 'melbourne',
      displayName: null,
      createdAt: null,
      kids: [],
      festivals: [],
      cuisinePreferences: ['indian'],
      upcomingFestival: null,
    }),
}));
