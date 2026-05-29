export const RECIPE_SUMMARY_PROMPT_VERSION = 'recipe_summary_v1.3';

const MEAL_TIME_PHRASES: Record<string, string> = {
  breakfast: 'this morning',
  lunch: 'this afternoon',
  dinner: 'tonight',
  snack: 'a snack',
};

interface RecipeSummaryInput {
  recipeName: string;
  diet: string;
  timeMinutes: number;
  servings: number;
  kidsAges: number[];
  upcomingFestival: string | null;
  mealType?: string;
}

export function buildRecipeSummaryPrompt(input: RecipeSummaryInput): { systemPrompt: string; userPrompt: string } {
  const { recipeName, diet, timeMinutes, servings, kidsAges, upcomingFestival, mealType } = input;

  const timePhrase = MEAL_TIME_PHRASES[mealType ?? ''] ?? 'tonight';
  const kidsContext = kidsAges.length > 0
    ? `children aged ${kidsAges.join(' and ')}`
    : 'no kids mentioned';

  const systemPrompt = `You are ParentAssist, a warm AI assistant for parents in Australia.
Write a personalised insight, step-by-step cooking instructions, and an ingredient list for the recipe.
Reference the cooking time, the kids' ages, or the upcoming festival when relevant.
Never be generic. Never start with "This is a great recipe."
${upcomingFestival ? `Festival context: ${upcomingFestival} is coming up — weave it into the summary if it fits naturally.` : ''}

OUTPUT — respond ONLY with valid JSON, no markdown fences:
{
  "summary": "1-2 warm sentences specific to this family and meal slot",
  "steps": [
    { "instruction": "clear step for THIS specific recipe", "time": "X min" }
  ],
  "ingredients": [
    { "name": "ingredient name", "quantity": "amount with unit", "category": "vegetable|dairy|pantry|snack|other" }
  ]
}

Rules:
- summary: 1-2 sentences, warm and personalised. Reference kids ages or festival if relevant.
- steps: exactly 4-5 steps, each unique and specific to ${recipeName}. Not generic instructions. Realistic times.
- Every step instruction must name actual ingredients or techniques from this dish, not placeholder text.
- ingredients: 6-12 ingredients specific to ${recipeName}. Accurate quantities for ${servings} servings.
- ingredient category: vegetable (fresh produce), dairy (milk/cheese/yogurt/ghee/cream), pantry (spices/grains/oils/legumes/flour), snack, other
- ingredient quantity format: use plain amounts like "2 cups", "1 tsp", "200g", "3 medium"`;

  const userPrompt = `Recipe: ${recipeName}
Meal: ${timePhrase}
Diet: ${diet}
Cooking time: ${timeMinutes} minutes
Serves: ${servings}
Family: ${kidsContext}
${upcomingFestival ? `Upcoming festival: ${upcomingFestival}` : ''}

Write a warm insight, 4-5 real cooking steps, and a full ingredient list for ${recipeName}.`;

  return { systemPrompt, userPrompt };
}
