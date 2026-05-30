// Inline to avoid cross-package resolution issues in this package's tsconfig
type SupervisionLevel = 'independent' | 'light' | 'active' | 'adult_only';

// ── Day Flow types ─────────────────────────────────────────────────────────────

export interface DayFlowMorning {
  emoji: string;
  title: string;
  hint: string;
  mealSuggestion: string | null;       // human-readable name — used for useRecipeImage
  mealSuggestionId: string | null;     // future: link to /ai/meal-suggestions
}

export interface DayFlowAfternoon {
  emoji: string;
  title: string;
  hint: string;
  activitySuggestion: string | null;
  activitySuggestionId: string | null;
}

export interface DayFlowEvening {
  emoji: string;
  title: string;
  hint: string;
  mealSuggestion: string | null;
  mealSuggestionId: string | null;
}

export interface DayFlow {
  greeting: string;
  aiNudge: string;
  morning: DayFlowMorning;
  afternoon: DayFlowAfternoon;
  evening: DayFlowEvening;
  festivalMoment: string | null;
  tomorrowPeek: string | null;
}

// ── Generic AI types ───────────────────────────────────────────────────────────

/** Standard wrapper for every AI API response */
export interface AIResponse<T> {
  data: T;
  model: string;
  prompt_version: string;
  cached: boolean;
  latency_ms: number;
}

/** Every kids-adjacent AI output must carry these fields */
export interface KidsSafetyMetadata {
  ageMin: number;
  ageMax: number;
  supervisionLevel: SupervisionLevel;
  safetyNote: string;
}

/** Structured error returned by all AI routes */
export interface AIError {
  code: 'rate_limited' | 'paywall' | 'moderation_fail' | 'provider_error' | 'validation_error';
  message: string;
  retryAfterSeconds?: number;
}

/** Zod-validated output from validateAIOutput() in services/moderation.ts */
export interface ValidatedAIOutput<T> {
  valid: boolean;
  data?: T;
  violations: string[];
}

// ── Festival Plan types ────────────────────────────────────────────────────────

export type FestivalSupervisionLevel = 'independent' | 'light' | 'close' | 'adult_only';

export interface FestivalFoodItem {
  name: string;
  description: string;
  timeMinutes: number;
  kidsCanHelp: boolean;
  kidsHelpNote: string;
  allergyNote: string;
  makeAhead: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface FestivalKidsActivity {
  name: string;
  description: string;
  ageMin: number;
  ageMax: number;
  timeMinutes: number;
  supervisionLevel: FestivalSupervisionLevel;
  safetyNote: string;
  materialsNeeded: string;
  culturalConnection: string;
}

export interface FestivalDecorItem {
  name: string;
  description: string;
  kidFriendly: boolean;
  budget: string;
  whereToFind: string;
  apartmentFriendly: boolean;
}

export interface FestivalShoppingItem {
  id: string;
  item: string;
  quantity: string;
  category: 'pantry' | 'produce' | 'decor' | 'craft';
  whereToFind: string;
  affiliateLink?: string;
}

export interface FestivalPlan {
  greeting: string;
  culturalNote: string;
  food: FestivalFoodItem[];
  kidsActivities: FestivalKidsActivity[];
  decor: FestivalDecorItem[];
  weekPlan: string;
  shoppingList: FestivalShoppingItem[];
}

// ── Kids Activities types ──────────────────────────────────────────────────────

export type KidsActivitySupervisionLevel = 'independent' | 'light' | 'close' | 'adult_only';

export interface KidsActivitySuggestion {
  id: string;
  name: string;
  description: string;
  ageMin: number;
  ageMax: number;
  timeMinutes: number;
  setting: 'indoor' | 'outdoor' | 'either';
  supervisionLevel: KidsActivitySupervisionLevel;
  safetyNote: string;
  materialsNeeded: string;
  learningValue: string;
  culturalConnection: string | null;
  messLevel: 'none' | 'low' | 'medium' | 'high';
  siblingFriendly: boolean;
  costAud: string | null;
  festivalTag?: string;
  steps?: Array<{ step: number; instruction: string; tip?: string }>;
  /** Parent involvement level — used in ActivityDetailScreen */
  parentInvolvement?: 'solo' | 'minimal' | 'some_help' | 'together';
  parentInvolvementNote?: string;
  parentTips?: string[];
  whyItWorks?: string;
  /** Context in which this activity was suggested (e.g. "while_cooking") */
  parentContext?: string;
}

export type KidsActivitiesResponse =
  | {
      success: true;
      fromCache: boolean;
      promptVersion: string;
      activities: KidsActivitySuggestion[];
      safetyReminder: string;
    }
  | {
      success: false;
      error: 'free_tier_limit';
      message: string;
      requestId: string;
      paywall: {
        trigger: 'daily_limit';
        callsUsed: number;
        callsLimit: number;
        resetsAt: string;
        paywallCopy: string;
      };
      fallbackActivities: KidsActivitySuggestion[];
      safetyReminder: string;
    }
  | {
      success: false;
      error: 'ai_unavailable';
      message: string;
      requestId: string;
      fallbackActivities: KidsActivitySuggestion[];
      safetyReminder: string;
    };

export type FestivalPlanResponse =
  | {
      success: true;
      fromCache: boolean;
      savedPlanId: string;
      promptVersion: string;
      plan: FestivalPlan;
    }
  | {
      success: false;
      error: 'subscription_required';
      message: string;
      requestId: string;
      paywall: {
        trigger: 'feature_gate';
        featureName: string;
        paywallCopy: string;
      };
      teaser: {
        greeting: string;
        culturalNote: string;
        food: Array<{ name: string }>;
        kidsActivities: Array<{ name: string }>;
        decor: Array<{ name: string }>;
      };
    }
  | {
      success: false;
      error: 'ai_unavailable';
      message: string;
      requestId: string;
      fallbackPlan: FestivalPlan;
    };
