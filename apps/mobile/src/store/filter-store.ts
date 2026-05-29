import { create } from 'zustand';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type TimeFilter = '15min' | '30min' | 'more';

interface FilterDefaults {
  mealType: MealType;
  timeFilter: TimeFilter;
  selectedCuisine: string | null;
  diet: string;
}

interface FilterState {
  mealType: MealType;
  diet: string;
  timeFilter: TimeFilter;
  mood: string;
  spiceOverride: string | null;
  refreshCount: number;
  selectedCuisine: string | null;
  hasBeenInitialised: boolean;

  setMealType: (mealType: MealType) => void;
  setDiet: (diet: string) => void;
  setTimeFilter: (timeFilter: TimeFilter) => void;
  setMood: (mood: string) => void;
  setSpiceOverride: (spice: string | null) => void;
  incrementRefresh: () => void;
  setSelectedCuisine: (cuisine: string | null) => void;
  initialise: (defaults: FilterDefaults) => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  mealType: 'breakfast',
  diet: 'veg',
  timeFilter: '30min',
  mood: 'comfort',
  spiceOverride: null,
  refreshCount: 0,
  selectedCuisine: null,
  hasBeenInitialised: false,

  setMealType: (mealType) => set({ mealType }),
  setDiet: (diet) => set({ diet }),
  setTimeFilter: (timeFilter) => set({ timeFilter }),
  setMood: (mood) => set({ mood }),
  setSpiceOverride: (spiceOverride) => set({ spiceOverride }),
  incrementRefresh: () => set((s) => ({ refreshCount: s.refreshCount + 1 })),
  setSelectedCuisine: (selectedCuisine) => {
    if (__DEV__) console.log('[FILTER STORE] cuisine set to:', selectedCuisine);
    set({ selectedCuisine });
  },

  initialise: (defaults) =>
    set((s) => {
      if (s.hasBeenInitialised) return {};
      return {
        mealType: defaults.mealType,
        timeFilter: defaults.timeFilter,
        selectedCuisine: defaults.selectedCuisine,
        diet: defaults.diet,
        hasBeenInitialised: true,
      };
    }),
}));
