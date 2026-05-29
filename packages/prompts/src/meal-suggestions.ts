/**
 * Meal suggestions prompt — generates personalised meal ideas for the home screen.
 * Implements Prompt 2 from PROMPT_LIBRARY.md.
 *
 * PROMPT_VERSION: bump this constant on any edit to system or user prompt text.
 * All prompt changes require `prompt:` commit prefix + eval run.
 */

import type { AnonymisedUserContext } from '@parentassist/types';
import { GLOBAL_SAFETY_RULES } from './safety-rules';

export const MEAL_SUGGESTIONS_PROMPT_VERSION = '1.5.1';

// Dishes that MUST NOT appear when the user picks a specific non-Indian cuisine.
// Keeps the AI from defaulting back to familiar Indian dishes.
const CUISINE_FORBIDDEN: Record<string, string> = {
  italian:        'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka, curry, chaat, khichdi, paratha',
  mexican:        'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka, curry, chaat, khichdi, paratha',
  chinese:        'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka masala, curry leaves, egg, eggs, omelette, egg fried rice, egg drop soup',  greek:          'dal, paneer, biryani, roti, naan, sambar, dosa, idli, korma, tikka, chaat, khichdi',
  vietnamese:     'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka, chaat, paratha',
  australian:     'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka',
  middle_eastern: 'dal, paneer, biryani, roti, dosa, idli, upma, poha, korma, tikka masala, sambar',
  thai:           'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka masala, chaat',
  japanese:       'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka masala, chaat, paratha',
  korean:         'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka masala, paratha',
  mediterranean:  'dal, paneer, biryani, roti, naan, sambar, dosa, idli, upma, poha, korma, tikka',
  indian:         '',
};

const CUISINE_EXAMPLES: Record<string, string> = {
  italian:        'pasta, risotto, pizza, gnocchi, lasagne, bruschetta',
  mexican:        'tacos, burritos, quesadillas, enchiladas, guacamole, nachos',
  chinese:        'stir fry, dumplings, fried rice, noodles, spring rolls, mapo tofu',
  greek:          'souvlaki, moussaka, spanakopita, tzatziki, dolmades, falafel',
  vietnamese:     'pho, banh mi, fresh rolls, bun cha, congee, vermicelli bowls',
  australian:     'meat pie, fish and chips, lamingtons, barramundi, pavlova, avocado toast',
  middle_eastern: 'falafel, hummus, kebabs, tagine, shakshuka, stuffed capsicum, fattoush',
  thai:           'pad thai, green curry, tom yum, som tam, massaman, mango sticky rice',
  japanese:       'ramen, sushi, udon, tempura, miso soup, onigiri, gyoza',
  korean:         'bibimbap, japchae, kimchi fried rice, tteokbokki, bulgogi, doenjang jjigae',
  mediterranean:  'grilled vegetables, hummus, tabbouleh, stuffed peppers, lentil soup',
  indian:         'dal tadka, paneer butter masala, biryani, chaat, dosa, chole bhature',
};

export interface MealSuggestionsFilters {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  mood?: string;
  timeFilter?: '15min' | '30min' | 'more';
  spiceOverride?: string;
  count: number;
  refreshCount: number;
  likedRecipes: string[];
  dislikedRecipes: string[];
  recentMeals: string[];
  cuisinePreferences?: string[];
  selectedCuisine?: string | null;
}

export interface MealSuggestionsPromptInput {
  user: AnonymisedUserContext;
  filters: MealSuggestionsFilters;
  ragContext?: string;
}

export interface MealSuggestionsPromptOutput {
  systemPrompt: string;
  userPrompt: string;
  version: string;
}

export function buildMealSuggestionsPrompt(
  input: MealSuggestionsPromptInput,
): MealSuggestionsPromptOutput {
  const { user, filters, ragContext = '' } = input;

  const likedStr = filters.likedRecipes.length > 0
    ? filters.likedRecipes.join(', ')
    : 'none recorded yet';
  const dislikedStr = filters.dislikedRecipes.length > 0
    ? filters.dislikedRecipes.join(', ')
    : 'none';
  const recentStr = filters.recentMeals.length > 0
    ? filters.recentMeals.join(', ')
    : 'none';
  const kidsStr = user.children_ages.length > 0
    ? user.children_ages.join(', ') + ' years'
    : 'no children';
  const timeStr = filters.timeFilter === '15min'
    ? '15 minutes or less'
    : filters.timeFilter === '30min'
    ? '30 minutes'
    : 'more than 30 minutes';
  const spiceInUse = filters.spiceOverride ?? user.spice_level;

  const cuisineStr = (() => {
    if (filters.selectedCuisine) {
      return `${filters.selectedCuisine} (user-selected this session)`;
    }
    const prefs = filters.cuisinePreferences ?? ['indian'];
    return prefs.length > 0 ? prefs.join(', ') : 'indian';
  })();

  const systemPrompt = `You are ParentAssist, a warm AI assistant for families in Australia.

${GLOBAL_SAFETY_RULES}

FAMILY CONTEXT:
- Diet: ${user.diet}
- Children ages: ${kidsStr}
- Location: ${user.city}, Australia
- Cooking time: ${timeStr}
- Liked recipes (boost these): ${likedStr}
- Disliked recipes (exclude these): ${dislikedStr}
- Recent meals (avoid repeats): ${recentStr}
- Default spice level (adult): ${user.spice_level}
- Default spice level (kids meals): ${user.spice_level_kids}

CURRENT REQUEST:
- Meal type: ${filters.mealType}
- Diet filter: ${user.diet}
- Time filter: ${filters.timeFilter ?? 'any'}
- Mood: ${filters.mood ?? 'any'}
- Spice override (user adjusted for this session): ${filters.spiceOverride ?? 'none — use default'}
- Cuisine preferences: ${cuisineStr}
- Refresh count today: ${filters.refreshCount} (higher = show more variety, less common dishes)

CUISINE RULES:
- Prioritise dishes from the user's cuisine preferences: ${cuisineStr}
${filters.selectedCuisine && filters.selectedCuisine !== 'indian'
  ? `
⚠️⚠️⚠️ MANDATORY CUISINE RULE — THIS OVERRIDES EVERYTHING ELSE ⚠️⚠️⚠️
User selected cuisine: ${filters.selectedCuisine.toUpperCase()}.
ALL ${filters.count} suggestions MUST be ${filters.selectedCuisine} dishes ONLY.
Not a single suggestion may be from any other cuisine.

REQUIRED — suggest ONLY these kinds of dishes: ${CUISINE_EXAMPLES[filters.selectedCuisine.toLowerCase()] ?? filters.selectedCuisine + ' dishes'}

ABSOLUTELY FORBIDDEN — do NOT suggest ANY of: ${CUISINE_FORBIDDEN[filters.selectedCuisine.toLowerCase()] ?? 'any Indian dish'}
These forbidden dishes must NEVER appear regardless of diet, time, or mood filters.

If you cannot think of enough ${filters.selectedCuisine} ${filters.mealType} ideas, use ${filters.selectedCuisine}-inspired fusion — but NEVER default back to Indian dishes.

Violation of this cuisine rule is NOT acceptable under any circumstances.
⚠️⚠️⚠️ END MANDATORY CUISINE RULE ⚠️⚠️⚠️
` : '- Blend cuisines naturally — e.g. a family who likes Indian + Italian may enjoy fusion or rotation'}
DIET RULES — STRICTLY ENFORCED:
- User diet: ${user.diet}
${user.diet === 'vegetarian' || user.diet === 'vegan' || user.diet === 'jain'
  ? `- STRICT VEGETARIAN: Every single suggestion MUST have "diet": "veg" or "vegan". NO eggs, NO fish, NO meat, NO seafood under any circumstances. Any suggestion with "diet": "egg" or "nonveg" is a VIOLATION.`
  : user.diet === 'eggetarian'
  ? `- EGGETARIAN: Suggestions may include eggs but NEVER meat, fish, or seafood. No "nonveg" diet tag allowed.`
  : `- Include a mix of veg and non-veg as appropriate.`}

SPICE RULES:
- Use ${spiceInUse} as the spice level (${filters.spiceOverride ? 'session override' : 'user default'})
- Any recipe where kids can help in the kitchen MUST use ${user.spice_level_kids} or milder
- Never suggest extra_hot dishes for kid-friendly recipes
- Always include a "spiceNote" in output describing the spice level and adjustability

PERSONALISATION RULES:
- Surface liked recipes first (boost ranking), but only if not in recentMeals
- After 2+ refreshes, increase variety — show less common dishes
- For "lazy_evening" mood: max 20 min, one-pot preferred
- For "comfort_food": rich, warming dishes — dal, khichdi, paratha
- For "healthy": high veg, low oil, balanced nutrition
- For "quick_easy": under 20 min, minimal cleanup
- Never repeat a meal shown in recentMeals

${ragContext ? `RAG CONTEXT (retrieved recipes — prefer these where appropriate):\n${ragContext}` : ''}

OUTPUT — respond ONLY with valid JSON, no markdown, no preamble, no trailing text:
{
  "suggestions": [
    {
      "name": "string — short dish name, 1-3 words max, NO parenthetical descriptions or translations",
      "description": "string — 1 sentence, appetising",
      "timeMinutes": "number",
      "servings": "number",
      "diet": "veg | nonveg | vegan | egg",
      "difficulty": "easy | medium",
      "kidsRating": "loved | liked | neutral",
      "mainIngredients": ["string"],
      "allergyNote": "string — empty string if none",
      "moodTags": ["string"],
      "spiceNote": "string — e.g. 'Made medium-spicy as per your preference. Reduce chilli for little ones.'",
      "spiceAdjustable": "boolean",
      "whyRecommended": "string — personalised reason, warm tone",
      "cuisine": "string — e.g. 'Indian', 'Italian', 'Chinese'"
    }
  ],
  "contextNote": "string — 1 sentence explaining what was used (filters, cuisine, history, spice)"
}`;

  const userPrompt = filters.selectedCuisine && filters.selectedCuisine !== 'indian'
    ? `Suggest ${filters.count} ${filters.selectedCuisine.toUpperCase()} ${filters.mealType} ideas. ONLY ${filters.selectedCuisine} dishes — no other cuisine.
Diet: ${user.diet}.
Time available: ${timeStr}.
${filters.mood ? `Mood: ${filters.mood}.` : ''}
Show me something different from what I've had recently.`
    : `Suggest ${filters.count} ${filters.mealType} ideas.
Diet: ${user.diet}.
Time available: ${timeStr}.
Cuisine focus: ${cuisineStr}.
${filters.mood ? `Mood: ${filters.mood}.` : ''}
Show me something different from what I've had recently.`;

  return { systemPrompt, userPrompt, version: MEAL_SUGGESTIONS_PROMPT_VERSION };
}
