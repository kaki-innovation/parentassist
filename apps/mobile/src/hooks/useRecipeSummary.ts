import { useQuery } from '@tanstack/react-query';
import { useUserStore } from '../store/user-store';
import { apiPost } from '../services/api-client';
import type { IngredientCategory } from '../store/shopping-store';

const MEAL_TIME_PHRASES: Record<string, string> = {
  breakfast: 'this morning',
  lunch: 'this afternoon',
  dinner: 'tonight',
  snack: 'a snack',
};

export interface RecipeStep {
  instruction: string;
  time: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: string;
  category: IngredientCategory;
}

interface RecipeSummaryResponse {
  success: boolean;
  summary: string;
  steps: RecipeStep[];
  ingredients: RecipeIngredient[];
  fromCache: boolean;
}

interface UseRecipeSummaryParams {
  recipeId: string;
  recipeName: string;
  timeMinutes: number;
  diet: string;
  servings: number;
  mealType?: string;
}

const FALLBACK_STEPS: RecipeStep[] = [
  { instruction: 'Prepare all ingredients and set aside.', time: '5 min' },
  { instruction: 'Heat pan over medium heat and add oil or ghee.', time: '2 min' },
  { instruction: 'Cook following the recipe method, stirring as needed.', time: '10 min' },
  { instruction: 'Season to taste and serve hot.', time: '3 min' },
];

export function useRecipeSummary(params: UseRecipeSummaryParams) {
  const session = useUserStore((s) => s.session);

  const { recipeId, recipeName, timeMinutes, diet, servings, mealType } = params;

  const timePhrase = MEAL_TIME_PHRASES[mealType ?? ''] ?? 'tonight';
  const fallbackSummary = `A great choice for ${timePhrase} — quick, delicious and loved by kids.`;

  const { data, isLoading } = useQuery({
    queryKey: ['recipe-summary', recipeId, mealType ?? 'dinner'],
    queryFn: async (): Promise<{ summary: string; steps: RecipeStep[]; ingredients: RecipeIngredient[] }> => {
      if (!session?.access_token) return { summary: fallbackSummary, steps: FALLBACK_STEPS, ingredients: [] };
      try {
        const response = await apiPost<RecipeSummaryResponse>(
          '/ai/recipe-summary',
          { recipeId, recipeName, timeMinutes, diet, servings, mealType },
          session.access_token,
        );
        return {
          summary: response.summary ?? fallbackSummary,
          steps: response.steps?.length > 0 ? response.steps : FALLBACK_STEPS,
          ingredients: response.ingredients ?? [],
        };
      } catch {
        return { summary: fallbackSummary, steps: FALLBACK_STEPS, ingredients: [] };
      }
    },
    enabled: !!session && !!recipeId,
    staleTime: 0,
    retry: false,
  });

  return {
    summary: data?.summary ?? (isLoading ? null : fallbackSummary),
    steps: data?.steps ?? (isLoading ? undefined : FALLBACK_STEPS),
    ingredients: data?.ingredients ?? [],
    isLoading,
  };
}
