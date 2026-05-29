# ParentAssist — CLAUDE.md
> Read this first. Every session. No exceptions.

## What this app is

**"Your calm companion for everyday family life."**

ParentAssist is NOT a recipe app with a kids feature bolted on.
It is a **calm household decision assistant** that simultaneously answers:
- "What do I cook quickly?" → Meal row
- "What keeps my child busy?" → Activity row
- "What do I need to buy?" → Smart pantry / Shopping list
- "What's my plan today?" → Today screen
- "What's coming up culturally?" → Festivals screen

The core emotional promise: **reduce mental overload, not add work.**

---

## Tech stack

| Layer | Tech |
|---|---|
| Mobile | React Native + Expo SDK 54 |
| Router | Expo Router (file-based) |
| API | Fastify, Node, port 3001 |
| Database | Supabase (auth + profiles) |
| Cache | Redis via Upstash (TLS) |
| AI | Anthropic Claude (claude-sonnet-4-5 in production) |
| State | Zustand |
| Data fetching | TanStack Query |
| Images | expo-image with blurhash placeholders |
| Config | @parentassist/config (shared tokens) |

**Dev setup:** iPhone on Expo Go, Mac IP `192.168.68.108:3001`

---

## Monorepo structure

```
parentassist/
├── apps/
│   ├── mobile/                   # React Native app
│   │   ├── app/
│   │   │   ├── (app)/            # Authenticated routes
│   │   │   │   ├── index.tsx     # Home screen (tab)
│   │   │   │   ├── today.tsx     # Today screen (tab)
│   │   │   │   ├── festivals.tsx # Festivals screen (tab)
│   │   │   │   ├── me.tsx        # Profile screen (tab)
│   │   │   │   ├── recipe-detail.tsx      # Shared detail screen
│   │   │   │   ├── activity-detail.tsx    # Shared detail screen
│   │   │   │   ├── shopping-list.tsx      # Shopping list screen
│   │   │   │   ├── festival-detail.tsx    # Festival guide screen
│   │   │   │   └── festival-plan.tsx      # Plan for festival screen
│   │   │   ├── (auth)/           # Auth routes
│   │   │   ├── (onboarding)/     # Onboarding routes
│   │   │   └── _layout.tsx
│   │   └── src/
│   │       ├── components/
│   │       │   └── home/         # Home-specific components
│   │       │       ├── MealCard.tsx
│   │       │       ├── DiwaliRibbon.tsx
│   │       │       ├── VoiceBar.tsx
│   │       │       ├── FilterSheet.tsx
│   │       │       └── SkeletonCard.tsx
│   │       ├── hooks/
│   │       │   ├── useAISuggestions.ts   # Meal AI hook
│   │       │   ├── useKidsActivities.ts  # Activity AI hook
│   │       │   ├── useUserProfile.ts
│   │       │   └── useRecipeImage.ts
│   │       ├── screens/
│   │       │   ├── RecipeDetailScreen.tsx
│   │       │   └── ActivityDetailScreen.tsx
│   │       └── store/
│   │           ├── user-store.ts
│   │           ├── filter-store.ts
│   │           ├── recipe-store.ts
│   │           ├── activity-store.ts
│   │           ├── plan-store.ts         # Today timeline items
│   │           └── shopping-store.ts     # Smart pantry + list
│   └── api/
│       └── src/
│           ├── routes/
│           │   └── ai/
│           │       ├── meal-suggestions.ts
│           │       ├── kids-activities.ts
│           │       └── recipe-summary.ts
│           └── services/
│               └── redis.ts
├── packages/
│   ├── config/                   # Shared design tokens
│   ├── types/                    # Shared TypeScript types
│   └── prompts/                  # AI prompt templates
└── docs/
    ├── CLAUDE.md                 # This file
    └── ARCHITECTURE.md
```

---

## Navigation — 4 tabs (no Kids tab)

```
Bottom Tab Bar: Home · Today · Festivals · Me
```

The Kids tab was removed. The Home screen IS the kids activity discovery surface — the activity row is infinite-scroll, equal weight to meals. Kids tab was redundant.

### Full route map

```
Home (index.tsx)
  └── tap meal card    → recipe-detail.tsx
        ├── Add to shopping list → shopping-list.tsx
        └── Add to Today         → today.tsx

  └── tap activity card → activity-detail.tsx
        ├── Add missing items → shopping-list.tsx (materials section)
        └── Add to Today      → today.tsx

  └── cart icon (header) → shopping-list.tsx
  └── festival strip     → festival-detail.tsx

Today (today.tsx)
  └── tap meal card    → recipe-detail.tsx
  └── tap activity     → activity-detail.tsx
  └── Need from store  → shopping-list.tsx

Festivals (festivals.tsx)
  └── tap festival     → festival-detail.tsx
        ├── Recipes tab    → recipe-detail.tsx
        ├── Checklist tab
        ├── Decor tab
        └── Plan for [Festival] → festival-plan.tsx
              └── Add all to Today → today.tsx

Me (me.tsx)
  └── Preferences      → edit preferences sheet
  └── Family           → family members sheet
  └── Saved recipes    → saved recipes list
  └── Saved activities → saved activities list
  └── Voice / AI chat  → voice.tsx
```

**Shared screens** (entered from multiple tabs):
- `recipe-detail.tsx` — Home, Today, Festivals
- `activity-detail.tsx` — Home, Today, Festivals
- `shopping-list.tsx` — Home header, Recipe detail CTA, Today bar

---

## Home screen — infinite discovery surface

Home is the **primary living discovery surface**. Not a preview. Not a teaser. The rows scroll infinitely.

### Layout (top to bottom)
1. Header — greeting + cart icon (with badge) + bell
2. Meal type filter chips — All · Breakfast · Lunch · Dinner · filter icon
3. **Meal row** — horizontal FlatList, infinite scroll
4. Divider
5. **Activity row** — horizontal FlatList, infinite scroll
6. Festival strip — contextual, only when festival within 7 days
7. Bottom pad

### Infinite scroll — pool pattern
- Each AI call returns **10–12 items**
- User sees 2–3 cards at a time (card width = ~50% screen)
- Items pop from local `pool[]` as user scrolls right
- New AI call fires only when pool drops below 3 items
- `onEndReachedThreshold={0.5}` on FlatList
- Filter change → clear pool → fresh AI call
- "Try different" / "New activity" → `regenerate: true`, same filters

### Card design — white background
- White card with rounded corners
- Image on top (aspect ratio 4:3)
- Heart icon overlaid top-right on image
- White body below image: name (bold) → description → meta row
- Meta row: veg dot + "Veg" · time (meals) OR age tag (activities)
- NO time badge on top of image (removed)

### Filter context sent to AI
**Meals:** mealType · diet · timeFilter · mood · selectedCuisine · seenIds (no repeats)
**Activities:** kidsAges · parentContext · messLevel · timeAvailable · activityType · seenIds

### Refresh buttons
- "✨ Try different" → meal row refresh (inline next to section header)
- "✨ New activity" → activity row refresh (inline next to section header)
- These are **separate** — each refreshes only its own row

---

## Recipe Detail screen

Entered from: Home meal card, Today timeline, Festival guide

### Layout
1. **Hero image** — full width, ~220px tall, status bar overlaid
   - Back arrow (top left, circular dark button)
   - Heart + Share icons (top right, circular dark buttons)
   - Recipe name overlaid bottom of image
2. **4-column meta row** — Time · Level · Diet · Portions (with icons)
3. **Short description** — 1–2 lines
4. **Two CTAs:**
   - Primary (green fill): 🛒 Add ingredients to shopping list
   - Secondary (green outline): 📅 Add to Today
5. **Tab switcher:** Ingredients | Method
6. **Ingredients tab:**
   - Servings adjuster (− 2 +) — scales all quantities
   - Ingredient list — plain text rows
   - "View all ingredients ∨" expand link
7. **Method tab:**
   - Numbered steps, plain numbered circles

**Removed:** Voice cook assistant (not working, removed cleanly — no placeholder)
**No other CTAs** — no cross-links, no "full recipe" button

---

## Activity Detail screen

Entered from: Home activity card, Today timeline, Festival guide

**"Recipe detail for activities"** — same calm, practical, actionable pattern.

### Layout
1. **Hero image** — same as recipe (full width, gradient, back + heart + share)
   - Name + context subtitle overlaid bottom
2. **Meta chips row** (horizontal scroll):
   - 👶 Ages · ⏱ Time · 🎨 Type · 🍳 Parent context · 🧹 Mess level
3. **Why this works** — short green card, emotionally reassuring copy
4. **Materials — smart split:**
   - "Probably already at home" section — dimmed rows with ✓
   - "Optional extras" section — normal weight
   - Uses `HOME_SUPPLIES` constant to auto-categorise
5. **"Add missing items" amber card** — only shows if missing items exist
6. **Steps** — numbered, same style as recipe
7. **Parent tips card**
8. **Learning + Safety** — two-column cards
9. **Parent involvement bar**
10. **Cultural connection** (if present)
11. **Sticky footer CTAs:**
    - Primary (accent): ▶ Start Activity
    - Secondary (outline): 📅 Add to Today
    - Tertiary link: ✨ Add missing items (opens MaterialsSheet modal)

### MaterialsSheet modal
- Shows missing items with quantity adjuster
- Shows "You already have" list with ✓
- Single CTA: "Add [n] items to shopping list"
- Connects to `shopping-store.addActivityMaterials()`
- Tone: calm, never pushy — "Add missing items" not "Shop for craft"

### HOME_SUPPLIES constant
```ts
const HOME_SUPPLIES = [
  'crayons', 'glue', 'scissors', 'paper', 'pencils',
  'tape', 'markers', 'ruler', 'cardboard', 'paint',
  'brushes', 'string', 'chalk'
]
```

---

## Today screen

Full day timeline. Meals + activities together.

### Layout
1. Top bar — hamburger · "Today / 6 May Monday" · bell icon
2. Hero text — "Your plan for today 🌿" + sub + illustration
3. Timeline slots — Morning ☀️ · Afternoon 🌤 · Evening 🌙
4. Each timeline card:
   - Thumbnail image (56×56, rounded)
   - Time · Name · Type badge (Breakfast/Lunch/Activity/Dinner) · duration
   - Three-dot menu (reschedule, remove)
5. "🛒 Need from store" bar at bottom — "X items across Y recipes · View list →"

---

## Festivals screen

### Festivals list
- "Upcoming" header
- Hero card for nearest festival (large image, name, days until, CTA)
- "More festivals" list — thumbnail + name + date rows

### Festival Detail (Guide)
- Hero image with festival name
- 4 tabs: Recipes · Traditions · Decor · Checklist
- **Recipes tab:** horizontal recipe cards with "+ Add" per card
- **Checklist tab:** progress bar + checkbox items
- **"Plan for [Festival]" green CTA** at bottom → festival-plan.tsx

### Festival Plan screen
- Add festive recipes (horizontal cards with +)
- Add to your day (activity/puja slots with +)
- Shopping summary ("12 items needed")
- "✨ Add all to Today" primary CTA

---

## Shopping List screen

Accessed via: cart icon (Home header) · "Add ingredients" CTA (Recipe detail) · "Need from store" bar (Today)

### Smart Pantry features (MVP)

**1. Pantry staples auto-dim**
Hardcoded: `['salt','oil','turmeric','cumin','rice','pepper','garam masala']`
Matching ingredients render dimmed under "Probably in your kitchen already"

**2. Smart ingredient merge**
Same ingredient from multiple recipes → merged, summed quantity, "Merged from 2 recipes" sub-label, ×2 badge

**3. Recently used memory**
Last 48h of added recipes stored in shopping-store. Matching ingredient → "You may already have [x]" badge. No pantry tracking — recency only.

**4. Group by aisle/category**
Claude returns `category` with each ingredient: `vegetable | dairy | pantry | snack | other`
Client groups and sorts: Vegetables → Dairy → Pantry → Snacks → Other

**5. Activity materials in same list**
Recipe ingredients and activity materials in same list, visually separated with source labels.

### Smart Pantry — Phase 2 (future)
- "Cook with what's left" chip → ask what's in fridge → Claude suggests meals
- "Kitchen Memory" — remembers crayons, glue, paper plates etc.
- "Use leftovers tonight" — spinach from Tuesday → Palak dal suggestions

### Tone rules
| Say this | Not this |
|---|---|
| Add missing items | Add to shopping |
| Probably already at home | Track inventory |
| Missing items | Shop for craft |
| You already have these ✓ | Enter your pantry |

---

## Me screen

### Sections
- **Profile** — avatar, name, "View profile →"
- **My kitchen** — Preferences (diet/allergies/dislikes) · Family (manage members) · Kitchen info (pantry & tools)
- **My favourites** — Saved recipes (count) · Saved activities (count)
- **Settings** — Notifications · Help & support

---

## Design system — DO NOT CHANGE

### Colours
Use tokens from `@parentassist/config`. Never hardcode hex.
Key tokens: `colors.primary`, `colors.primaryLight`, `colors.primaryDark`, `colors.accent`, `colors.accentLight`, `colors.accentDark`, `colors.bgApp`, `colors.bgSurface`, `colors.textPrimary`, `colors.textSecondary`, `colors.textOnPrimary`, `colors.borderDefault`, `colors.borderChip`

### White background change (NEW)
Cards on Home, Recipe Detail, and Activity Detail now use **white card bodies** instead of the previous coloured/dark card backgrounds.

```ts
// From theme.ts — use these exact tokens:
import { palette, colors } from '@parentassist/config'

// Card body (white space below image)
backgroundColor: palette.white        // '#FFFFFF' — pure white card body

// Card border
borderColor: colors.borderChip        // '#D4E5DA' — eucalyptus 100, soft green border

// Screen background stays unchanged
backgroundColor: colors.bgApp         // '#FDFCFA' — shell, app background

// Sheet/modal surfaces stay unchanged
backgroundColor: colors.bgSurface     // '#FFFCF7' — warmWhite, NOT used for card bodies
```

- `palette.white` (`#FFFFFF`) → card body below image
- `colors.bgSurface` (`#FFFCF7`) → sheets, modals, nav bar (unchanged)
- `colors.bgApp` (`#FDFCFA`) → screen background (unchanged)
- Image sits on top (aspect 4:3), text below in white space
- This applies to MealCard and ActivityCard on Home row

### Typography
`fonts.heading`, `fonts.body`, `fonts.bodyMed` — from config. Never use raw font names.

### Spacing
`space.pagePad`, `space.gap`, `space.gapSm` — from config.

### Components
`components.filterButton`, `components.activePill` — from config.

### Shadows
`shadows.card`, `shadows.button` — from config.

### Radius
`radius.full`, `radius['3xl']`, `radius['2xl']`, `radius.lg`, `radius.md` — from config.

---

## Zustand stores

| Store | Purpose | Status |
|---|---|---|
| `user-store` | Auth, session, profile, preferences | EXISTS |
| `filter-store` | Meal filters (mealType, diet, time, mood, cuisine) | EXISTS |
| `recipe-store` | Active recipe for detail screen | EXISTS |
| `activity-store` | Active activity for detail screen | EXISTS |
| `plan-store` | Today timeline items (meals + activities) | BUILD |
| `shopping-store` | Smart pantry, ingredient list, checked state | BUILD |

### shopping-store shape
```ts
interface ShoppingItem {
  id: string
  name: string
  quantity: string
  category: 'vegetable' | 'dairy' | 'pantry' | 'snack' | 'other'
  fromRecipes: string[]      // recipe/activity names
  isStaple: boolean          // auto-dim in UI
  mayAlreadyHave: boolean    // from recent history
  checked: boolean
  mergedCount?: number       // if merged from multiple recipes
  isActivityMaterial?: boolean // from craft/activity
}

interface ShoppingStore {
  items: ShoppingItem[]
  recentIngredients: string[]  // last 48h ingredient names
  addFromRecipe: (recipe) => void       // merges + tags staples
  addActivityMaterials: (activityName, materials[]) => void
  toggleChecked: (id) => void
  clearChecked: () => void
  clearAll: () => void
  getGrouped: () => Record<string, ShoppingItem[]>
}
```

---

## API routes

| Route | Purpose |
|---|---|
| `POST /ai/meal-suggestions` | Returns 10–12 meal suggestions with category, mood tags, kids rating |
| `POST /ai/kids-activities` | Returns 10–12 activity suggestions with materials, steps, whyItWorks |
| `POST /ai/recipe-summary` | Returns AI summary + steps for recipe detail (max_tokens: 2048, timeout: 30s) |

**Model:** `claude-sonnet-4-5` in production (upgraded from haiku)

---

## Build priority order

1. **Home** — rebuild index.tsx, horizontal FlatList rows, white cards, pool pattern
2. **Recipe Detail** — rebuild RecipeDetailScreen, tabs + ingredients + servings
3. **shopping-store** — new Zustand store (needed by Recipe + Activity detail)
4. **Activity Detail** — surgical update to ActivityDetailScreen (materials smart split + sheet)
5. **Today** — full build today.tsx + plan-store
6. **Festivals** — rebuild festivals.tsx + new festival-detail.tsx + festival-plan.tsx
7. **Shopping List** — new shopping-list.tsx screen
8. **Me** — rebuild me.tsx

---

## Recently fixed (needs iPhone test)
- Recipe summary steps — `max_tokens` 700→2048, timeout 8s→30s
- Redis TLS connection to Upstash + eager connect on startup

## Known issues / pending
- Remove all debug `console.log` lines from API routes (task 6 from last session)
- Kids tab removed from nav — update `_layout.tsx` tab bar

---

## Key decisions log

| Decision | Reason |
|---|---|
| Kids tab removed | Home activity row is infinite-scroll — Kids tab was redundant |
| 4-tab nav: Home · Today · Festivals · Me | Cleaner, each tab has distinct purpose |
| Shopping list NOT in tab bar | It's an output of decisions, not a reason to open the app |
| Voice cook assistant removed | Not working, removed cleanly |
| Separate refresh per row | "Try different" and "New activity" are independent — one combined button creates confusion |
| White card backgrounds | More premium, matches reference design, text reads clearly below image |
| "Add missing items" not "Add to shopping" | Calm tone, avoids making activities feel like ecommerce |
| Pool pattern for infinite scroll | AI returns 10-12 items, pop from pool as user scrolls — feels infinite, few API calls |
