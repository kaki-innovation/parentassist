# ParentAssist — Architecture

## Overview

Monorepo. React Native mobile app + Fastify API + Supabase + Redis + Anthropic Claude.

```
parentassist/
├── apps/
│   ├── mobile/     React Native + Expo SDK 54
│   └── api/        Fastify, Node, port 3001
├── packages/
│   ├── config/     Shared design tokens (colors, fonts, spacing, radius, shadows)
│   ├── types/      Shared TypeScript types (KidsActivitySuggestion, etc.)
│   └── prompts/    AI prompt templates (versioned)
└── docs/
```

---

## Mobile app

### Router — Expo Router (file-based)

```
app/
├── _layout.tsx                  Root layout, auth gate
├── index.tsx                    Redirect → (app) or (auth)
├── (app)/
│   ├── _layout.tsx              Tab bar: Home · Today · Festivals · Me
│   ├── index.tsx                Home screen
│   ├── today.tsx                Today timeline
│   ├── festivals.tsx            Festivals list
│   ├── me.tsx                   Profile
│   ├── recipe-detail.tsx        re-export → RecipeDetailScreen
│   ├── activity-detail.tsx      re-export → ActivityDetailScreen
│   ├── shopping-list.tsx        Shopping list screen
│   ├── festival-detail.tsx      Festival guide (Recipes/Traditions/Decor/Checklist tabs)
│   ├── festival-plan.tsx        Plan for festival
│   └── voice.tsx                Family AI chat
├── (auth)/
│   ├── sign-in.tsx
│   ├── sign-up.tsx
│   └── welcome.tsx
└── (onboarding)/
    ├── welcome.tsx
    ├── kids.tsx
    ├── preferences.tsx
    └── festivals.tsx
```

### Tab bar (_layout.tsx)

```
Home (index)  |  Today  |  Festivals  |  Me
```

Note: Kids tab **removed**. 4 tabs only.

### Screen inventory

| Screen | File | Status | Notes |
|---|---|---|---|
| Home | `(app)/index.tsx` | REBUILD | Infinite scroll rows |
| Today | `(app)/today.tsx` | BUILD | Timeline, morning/afternoon/evening |
| Festivals | `(app)/festivals.tsx` | REBUILD | List + hero card |
| Me | `(app)/me.tsx` | REBUILD | Profile + settings |
| Recipe Detail | `src/screens/RecipeDetailScreen.tsx` | REBUILD | Tabs + ingredients + servings |
| Activity Detail | `src/screens/ActivityDetailScreen.tsx` | UPDATE | Smart materials + sheet |
| Shopping List | `(app)/shopping-list.tsx` | BUILD | Smart pantry screen |
| Festival Detail | `(app)/festival-detail.tsx` | BUILD | Guide with 4 tabs |
| Festival Plan | `(app)/festival-plan.tsx` | BUILD | Plan + Add all to Today |
| Voice | `(app)/voice.tsx` | EXISTS | Family AI chat |

---

## State management — Zustand

### Existing stores

**user-store**
```ts
{ user, session, cookingTimeMax, cuisinePreferences, dietPreference, upcomingFestival }
```

**filter-store**
```ts
{
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  timeFilter: '15min' | '30min' | 'more'
  mood: 'comfort' | 'lazy' | 'healthy' | 'special'
  selectedCuisine: string | null
  diet: string
  spiceOverride: string | null
  refreshCount: number
  hasBeenInitialised: boolean
  // actions: setMealType, setTimeFilter, setMood, setSelectedCuisine, incrementRefresh, initialise
}
```

**recipe-store**
```ts
{ activeRecipe: RecipeData | null, setActiveRecipe }
```

**activity-store**
```ts
{ activeActivity: KidsActivitySuggestion | null, setActiveActivity }
```

### New stores to build

**plan-store** — Today timeline
```ts
interface PlanItem {
  id: string
  type: 'meal' | 'activity' | 'event'
  name: string
  timeSlot: 'morning' | 'afternoon' | 'evening'
  scheduledTime?: string     // "8:00 AM"
  durationMinutes: number
  servings?: number          // meals only
  ageRange?: string          // activities only
  typeBadge: 'Breakfast' | 'Lunch' | 'Dinner' | 'Activity' | 'Snack'
  imageQuery?: string
  recipeId?: string
  activityId?: string
}

interface PlanStore {
  items: PlanItem[]
  addMeal: (recipe, timeSlot) => void
  addActivity: (activity, timeSlot) => void
  removeItem: (id) => void
  clearAll: () => void
  // legacy compat:
  setAfternoonActivity: (activity) => void
}
```

**shopping-store** — Smart pantry
```ts
interface ShoppingItem {
  id: string
  name: string
  quantity: string
  category: 'vegetable' | 'dairy' | 'pantry' | 'snack' | 'other'
  fromRecipes: string[]       // source recipe/activity names
  isStaple: boolean           // auto-dim (salt, oil, turmeric etc.)
  mayAlreadyHave: boolean     // used in last 48h
  checked: boolean
  mergedCount?: number        // merged from N recipes
  isActivityMaterial?: boolean
}

interface ShoppingStore {
  items: ShoppingItem[]
  recentIngredients: string[] // names from last 48h
  addFromRecipe: (recipe: RecipeData) => void
  addActivityMaterials: (activityName: string, materials: string[]) => void
  toggleChecked: (id: string) => void
  clearChecked: () => void
  clearAll: () => void
  getGrouped: () => Record<string, ShoppingItem[]>
}

// Pantry staples — auto-dim
const PANTRY_STAPLES = [
  'salt', 'oil', 'turmeric', 'cumin', 'rice', 'pepper',
  'garam masala', 'mustard seeds', 'water'
]

// Home craft supplies — auto-categorise as "probably at home"
const HOME_SUPPLIES = [
  'crayons', 'glue', 'scissors', 'paper', 'pencils',
  'tape', 'markers', 'ruler', 'cardboard', 'paint',
  'brushes', 'string', 'chalk'
]
```

---

## Data fetching — TanStack Query

### Meal suggestions hook (`useAISuggestions`)
- Query key: `['meal-suggestions', debouncedFilters, refreshNonce]`
- Debounce: 800ms on filter changes
- Returns 10–12 suggestions per call
- Pool pattern: local `pool[]` holds unused items, new call fires at <3 remaining
- `regenerate: true` bypasses Redis cache
- Fallback: placeholder dishes on error/paywall

### Kids activities hook (`useKidsActivities`)
- Same pool pattern as meals
- Filter context: ageGroup · timeFilter · activityType · parentContext
- Used by both Home activity row AND activity detail refresh

### Recipe image hook (`useRecipeImage`)
- Unsplash API via API server
- Memoised by dish name
- Returns `{ uri, credit }`

---

## API server — Fastify

**Base URL:** `http://192.168.68.108:3001/v1` (dev)

### Routes

| Method | Path | Purpose |
|---|---|---|
| POST | `/ai/meal-suggestions` | 10–12 meal suggestions |
| POST | `/ai/kids-activities` | 10–12 activity suggestions |
| POST | `/ai/recipe-summary` | Recipe AI summary + steps |
| POST | `/ai/festival-content` | Festival guide content |

### meal-suggestions payload
```ts
{
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  mood?: string
  timeFilter?: '15min' | '30min' | 'more'
  diet?: string
  spiceOverride?: string
  selectedCuisine?: string
  count: number              // request 10-12
  regenerate?: boolean       // bypass Redis cache
  seenIds?: string[]         // avoid repeats
}
```

### kids-activities payload
```ts
{
  ageGroup: '3-5' | '6-8' | '9+' | 'mixed'
  timeFilter?: 10 | 20 | 30
  activityType?: 'creative' | 'quiet_time' | 'brain_boost' | 'movement' | 'festival_fun'
  parentContext?: 'while_cooking' | 'work_call' | 'quick_reset' | 'rainy_day' | 'before_dinner' | 'wind_down'
  count: number
  regenerate?: boolean
  seenIds?: string[]
}
```

### AI model
- **Production:** `claude-sonnet-4-5`
- **recipe-summary:** `max_tokens: 2048`, timeout: 30s
- **meal-suggestions / kids-activities:** `max_tokens: 2048`

### Redis caching
- Provider: Upstash, TLS connection
- Eager connect on server startup
- Cache TTL: 2 hours for meal/activity suggestions
- `regenerate: true` bypasses cache

---

## AI prompt architecture — packages/prompts

### Meal suggestions prompt
Returns structured JSON:
```ts
{
  id, name, description, timeMinutes, servings,
  diet: 'veg' | 'nonveg' | 'vegan' | 'egg',
  difficulty: 'easy' | 'medium',
  kidsRating: 'loved' | 'liked' | 'neutral',
  mainIngredients: string[],
  allergyNote: string,
  moodTags: string[],
  spiceNote: string,
  cuisine: string,
  // NEW: for shopping list
  ingredients: {
    name: string,
    quantity: string,
    category: 'vegetable' | 'dairy' | 'pantry' | 'snack' | 'other'
  }[]
}
```

### Kids activities prompt (v2.0.0)
Returns structured JSON:
```ts
{
  id, name, description,
  ageMin, ageMax, timeMinutes,
  messLevel: 'none' | 'light' | 'medium',
  supervisionLevel: 'independent' | 'light' | 'present',
  activityType, parentContext,
  materialsNeeded: string,        // comma separated
  steps: { step, instruction, tip }[],
  whyItWorks: string,
  parentTips: string[],
  learningValue: string,
  safetyNote: string,
  parentInvolvement: 'solo' | 'minimal' | 'some_help' | 'together',
  parentInvolvementNote: string,
  culturalConnection?: string,
  costAud?: string
}
```

---

## Design system — @parentassist/config

### Colour tokens (DO NOT CHANGE)
```ts
colors.primary          // Main green
colors.primaryLight     // Light green background
colors.primaryDark      // Dark green text
colors.accent           // Warm coral/orange
colors.accentLight      // Light accent background
colors.accentDark       // Dark accent text
colors.bgApp            // App background
colors.bgSurface        // Card/surface background
colors.textPrimary      // Main body text
colors.textSecondary    // Muted text
colors.textOnPrimary    // Text on primary colour buttons
colors.textOnAccent     // Text on accent colour buttons
colors.borderDefault    // Default borders
colors.borderChip       // Filter chip borders
colors.vegGreen         // Veg indicator dot
colors.cardBgDosa       // Fallback card background (activity cards)
```

### White card pattern (NEW — Home + Recipe + Activity)
Cards now use **white card bodies** with image on top, text below. Use exact tokens:

```ts
import { palette, colors, radius, shadows } from '@parentassist/config'

// Card container
backgroundColor: palette.white          // '#FFFFFF' — pure white body
borderRadius: radius['3xl']             // 16px
borderWidth: 0.5
borderColor: colors.borderChip          // '#D4E5DA' — soft eucalyptus border

// Screen background — unchanged
backgroundColor: colors.bgApp           // '#FDFCFA' — shell

// Sheets/modals — unchanged
backgroundColor: colors.bgSurface       // '#FFFCF7' — warmWhite

// DO NOT use colors.bgSurface (#FFFCF7) for card bodies — it's warmWhite not white
// DO NOT hardcode '#ffffff' — use palette.white instead
```

### Typography scale
```ts
fonts.heading     // display headings
fonts.body        // body text
fonts.bodyMed     // medium weight body

fontSizes.xs      // 10px
fontSizes.sm      // 11px
fontSizes.base    // 12px
fontSizes.md      // 13px
fontSizes.lg      // 14px
fontSizes.xl      // 15px
fontSizes['2xl']  // 16px
fontSizes['5xl']  // 20px
fontSizes['6xl']  // 22px
fontSizes['7xl']  // 24px
```

### Component tokens
```ts
components.filterButton   // green pill filter button style
components.activePill     // active filter pill style
shadows.card              // card shadow
shadows.button            // button shadow
```

---

## Supabase

- **Auth:** email/password + Google SSO
- **URL:** `https://mjjffchlblywcqpbewkf.supabase.co`
- **Tables:** profiles, user_preferences, festival_preferences
- Profile loaded via `useUserProfile` hook on app mount

---

## Environment

```
API_URL=http://192.168.68.108:3001/v1          (dev mobile)
SUPABASE_URL=https://mjjffchlblywcqpbewkf.supabase.co
REDIS_URL=rediss://...@caring-molly-118257.upstash.io:6379
NODE_ENV=development
PORT=3001
```

---

## Navigation flows — complete

### From Home
```
Meal card tap → recipe-detail → { Add to shopping list → shopping-list }
                              → { Add to Today → today }
Activity card tap → activity-detail → { Add missing items → shopping-list }
                                    → { Add to Today → today }
Cart icon (header) → shopping-list
Festival strip → festival-detail
```

### From Today
```
Meal card → recipe-detail
Activity card → activity-detail
Need from store bar → shopping-list
```

### From Festivals
```
Festival card → festival-detail → { recipe tap → recipe-detail }
                                → { Plan for Festival → festival-plan }
                                → { Add all to Today → today }
```

### Shopping list — 3 entry points only
1. Cart icon top-right on Home header (badge shows item count)
2. "Add ingredients to shopping list" CTA on Recipe detail
3. "Need from store" bar on Today screen

---

## Key architectural decisions

| Decision | Rationale |
|---|---|
| Kids tab removed | Home activity row handles all discovery; Kids tab was redundant navigation |
| 4-tab nav | Each tab has a single clear purpose; no empty/weak tab |
| Shopping list not in tab bar | Output screen, not a primary destination; reached contextually |
| Pool pattern for infinite scroll | 10-12 items per AI call, pop from pool as user scrolls — minimal API cost |
| Single shared detail screens | recipe-detail and activity-detail entered from 3 tabs each — DRY |
| shopping-store built first | Recipe detail + Activity detail both depend on it |
| Voice assistant removed from recipe detail | Not working; removed cleanly with no placeholder |
| Separate row refresh buttons | Meals and activities are independent — one combined refresh causes confusion |
| White card backgrounds | Premium feel, text legibility, matches design reference |
| "Add missing items" CTA wording | Calm tone; avoids making activities feel like ecommerce |
| HOME_SUPPLIES + PANTRY_STAPLES hardcoded | Zero user input required; feels intelligent without maintenance overhead |
