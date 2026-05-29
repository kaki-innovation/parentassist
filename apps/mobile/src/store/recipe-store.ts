import { create } from 'zustand';

export interface ActiveRecipe {
  id: string;
  name: string;
  timeMinutes: number;
  diet: string;
  servings: number;
  isAIPick?: boolean;
  mealType?: string;
  moodTags?: string[];
  kidsRating?: 'loved' | 'liked' | 'neutral';
  allergyNote?: string;
}

interface RecipeStore {
  activeRecipe: ActiveRecipe | null;
  setActiveRecipe: (recipe: ActiveRecipe) => void;
  clearActiveRecipe: () => void;
}

export const useRecipeStore = create<RecipeStore>((set) => ({
  activeRecipe: null,
  setActiveRecipe: (recipe) => set({ activeRecipe: recipe }),
  clearActiveRecipe: () => set({ activeRecipe: null }),
}));
