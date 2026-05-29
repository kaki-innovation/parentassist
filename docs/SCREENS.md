# ParentAssist — Screen Specs

> Quick reference for every screen. What it shows, what it does, what it connects to.

---

## 1. Home (`(app)/index.tsx`) — REBUILD

**Purpose:** Living discovery surface. Answers "what to cook" AND "what to do with kids" simultaneously.

**Layout:**
```
Status bar (overlaid)
Header row: greeting | cart icon (badge) | bell icon
Meal filter chips: All · Breakfast · Lunch · Dinner · [filter icon]
──────────────────────────────────────────
Section: 🍲 Quick meal ideas        [✨ Try different]
Horizontal FlatList — infinite scroll → meal cards
──────────────────────────────────────────
Section: 🎨 Keep little hands busy  [✨ New activity]
Horizontal FlatList — infinite scroll → activity cards
──────────────────────────────────────────
Festival strip (only if festival within 7 days)
Bottom pad
```

**Card spec — white card body:**
- Width: `(screenWidth - pagePad*2 - gap) / 2` — 2 full cards + 3rd peeking at ~30%
- Container: `backgroundColor: palette.white` (`#FFFFFF`), `borderColor: colors.borderChip`, `borderRadius: radius['3xl']`
- Image: aspect 4:3, object-fit cover, heart icon top-right overlay only
- Body (white): name (bold, `colors.textPrimary`) → description (`colors.textSecondary`) → meta row
- Meal meta: veg dot (`colors.vegGreen`) + "Veg" · time (`colors.textSecondary`)
- Activity meta: age tag (amber chip: `background colors.accentLight`, text `colors.accentDark`)
- NO time badge overlaid on the image

**Scroll behaviour:**
- `FlatList` horizontal, `showsHorizontalScrollIndicator={false}`
- `onEndReachedThreshold={0.5}` fires `loadMore()`
- Pool pattern: AI returns 10–12, pop from pool as user scrolls
- New AI call fires when pool < 3

**Filter chips:**
- Quick meal type filter: All / Breakfast / Lunch / Dinner
- Filter icon → opens FilterSheet (meal filters: time, mood, cuisine, diet)
- Activity row has its own filter context (age, parent context, mess level) — stored in `filter-store` / `useKidsActivities`

**Entry points from Home:**
- Meal card → `recipe-detail`
- Activity card → `activity-detail`
- Cart icon → `shopping-list`
- Festival strip → `festival-detail`

---

## 2. Recipe Detail (`src/screens/RecipeDetailScreen.tsx`) — REBUILD

**Purpose:** Full recipe info with ingredients, method, and action CTAs.

**Layout:**
```
Hero image (220px tall, status bar overlaid on image)
  ← back button (dark circle)       ♡ share (dark circles top right)
  Recipe name overlaid bottom of hero

4-column meta row (border-divided):
  ⏱ Time | 🔥 Level | 🌿 Diet | 👥 Serves

Short description (1–2 lines, muted text)

[🛒 Add ingredients to shopping list]  ← primary green
[📅 Add to Today]                       ← green outline

[Ingredients]  [Method]  ← tab switcher

── Ingredients tab ──
Number of servings:  [−]  2  [+]     ← scales quantities
• 2 cups broccoli florets
• 1 small onion, chopped
• ...
View all ingredients ∨

── Method tab ──
① Heat oil in pan over medium heat...
② Add garlic and broccoli...
③ ...
```

**Servings adjuster:** scales all ingredient quantities proportionally.

**What's removed:** Voice cook assistant button (not working).

**Entry points:** Home meal card · Today timeline · Festival guide recipes

**Exits:** shopping-list (via CTA) · today (via CTA) · back

---

## 3. Activity Detail (`src/screens/ActivityDetailScreen.tsx`) — UPDATE

**Purpose:** Full activity info with smart materials and action CTAs.

**Surgical changes from current:**
- Materials grid → smart split (at home vs optional)
- Save button in footer → "✨ Add missing items" tertiary link
- Add `MaterialsSheet` modal component
- Add `HOME_SUPPLIES` constant
- Import `useShoppingStore`

**Layout:**
```
Hero image (260px, same as current)
  ← back        ♡  📺 YouTube  (top right)
  Activity name + context overlay

Meta chips (horizontal scroll):
  👶 Ages · ⏱ Time · 🎨 Type · 🍳 Context · 🧹 Mess

💡 Why this works  (green card — keep as-is)

Materials needed:
  Probably already at home    ← dimmed with ✓
  • Coloured paper ✓
  • Glue ✓
  • Scissors ✓

  Optional extras             ← normal weight
  • Coloured foam sheets
  • Pipe cleaners

[🛒 Add missing items card]   ← amber, only if missing items exist

Steps (keep as-is)
Parent tips (keep as-is)
Learning + Safety 2-col (keep as-is)
Parent involvement bar (keep as-is)
Cultural connection (keep as-is)

── Sticky footer ──
[▶ Start Activity]            ← primary accent
[📅 Add to Today]             ← outline
        ✨ Add missing items   ← tertiary text link
```

**MaterialsSheet modal:**
- Triggered by "Add missing items" card or footer link
- Shows: missing items (with − 1 + qty) · you already have (with ✓)
- CTA: "Add [n] items to shopping list"
- Connects to `shopping-store.addActivityMaterials()`

**HOME_SUPPLIES constant:**
```ts
['crayons','glue','scissors','paper','pencils','tape',
 'markers','ruler','cardboard','paint','brushes','string','chalk']
```

---

## 4. Today (`(app)/today.tsx`) — BUILD

**Purpose:** See and manage the full day plan — meals and activities together.

**Layout:**
```
Status bar
Top bar: ≡  |  Today / 6 May, Monday  |  🔔

Hero: "Your plan for today 🌿"
      "3 meals, 2 activities and beautiful moments planned."  [🌱 illus]

── ☀️ Morning ──
[card] 8:00 AM · Vegetable Upma · [Breakfast] · 20 mins · Serves 2  ⋮
[card] 10:30 AM · Coloring Fun  · [Activity]  · 15 mins · Ages 3–7  ⋮

── 🌤 Afternoon ──
[card] 1:00 PM · Broccoli Soup  · [Lunch]     · 20 mins · Serves 2  ⋮

── 🌙 Evening ──
[card] 7:00 PM · Paneer Stir Fry· [Dinner]    · 25 mins · Serves 2  ⋮

🛒 Need from store  |  6 items across 2 recipes  |  [View list]
```

**Timeline card:**
- Thumbnail 56×56 rounded
- Time (small muted) → Name (bold) → Type badge → meta
- Three-dot menu: reschedule / remove
- Type badges: Breakfast (amber) · Lunch (green) · Dinner (purple) · Activity (blue)

**"Need from store" bar:**
- Fixed at bottom above tab bar
- Shows count from `shopping-store.items.filter(!checked).length`
- Taps → `shopping-list`

**Data:** reads from `plan-store.items`

---

## 5. Festivals (`(app)/festivals.tsx`) — REBUILD

**Purpose:** Discover upcoming cultural festivals and plan for them.

**Layout:**
```
"Upcoming"
[Hero card — nearest festival]
  Large image · "Diwali in 3 days" · subtitle · [Explore guide →]

"More festivals"
[row] 🎆 Bhai Dooj · 16 Nov  >
[row] 🌾 Chhath Puja · 7 Nov  >
[row] 🎄 Christmas · 25 Dec   >
```

**Hero card:** full-width rounded image card, gradient overlay, name + days countdown + CTA button

---

## 6. Festival Detail (`(app)/festival-detail.tsx`) — BUILD

**Purpose:** Guide for a specific festival with recipes, traditions, decor, checklist.

**Layout:**
```
Hero image (100px, status bar overlaid)
  ← back
  "Diwali Guide"
  "Celebrate with food, traditions & togetherness"

[Recipes] [Traditions] [Decor] [Checklist]  ← tabs

── Recipes tab ──
"Popular recipes"  [View all]
[Besan Ladoo] [Kaju Katli] [Chole]  ← horizontal cards with "+ Add"

── Checklist tab ──
"3 of 8 tasks completed"
[===         ]  progress bar
☑ Deep clean & decorate home
☐ Buy diyas and lights
☐ Prepare sweets

[📅 Plan for Diwali]  ← green CTA → festival-plan
```

**Recipe cards:** tap → `recipe-detail`. "+ Add" → adds to shopping list.

---

## 7. Festival Plan (`(app)/festival-plan.tsx`) — BUILD

**Purpose:** Build a complete plan for a festival — add recipes, activities, see shopping summary, add all to Today.

**Layout:**
```
← Plan for Diwali

"Plan your meals & activities"
"We'll help you stay organised..."   [📅 illus]

Add festive recipes:
[Besan Ladoo +] [Kaju Katli +] [Chole +]  ← horizontal

Add to your day:
[🪔 Evening Puja · 6:00 PM  +]
[🎮 Family Game Time · 8:00 PM  +]

🛒 Shopping summary:
  12 items needed · From 3 recipes & activities   [🧺 illus]

[✨ Add all to Today]  ← primary green
```

---

## 8. Shopping List (`(app)/shopping-list.tsx`) — BUILD

**Purpose:** Smart pantry-aware shopping list built from recipes and activities.

**Layout:**
```
← Shopping List                                    ⋮

[Summary card]
  8 items · Need from store         [🧺]
  From 3 recipes & 2 activities
  [+ Add item]

[✨ You probably already have]  ← amber card
  Salt · Turmeric · Olive oil · Cumin

── Need from store ──

Vegetables
🥦 Broccoli           1 head   ☐
🧅 Onion  ×2 merged   3 pcs    ☐

Dairy
🧀 Paneer  maybe✓     200g     ☐
🥛 Fresh cream        ½ cup    ☐

Pantry
🍞 Sourdough bread    2 slices ☐

From activities  (amber section label)
🌈 Coloured foam sheets  1 pack  ☐
🌿 Pipe cleaners         1 pack  ☐

── Probably in your kitchen ──  (dimmed)
🧂 Salt & pepper    — pantry staple
🫙 Olive oil        — pantry staple

[View recipes (2) →]   ← bottom CTA
[Share list]           ← secondary
```

**Smart features:**
- Pantry staples auto-dimmed
- Merged ingredients with ×N badge and "Merged from N recipes" sub-label
- "Maybe ✓" badge for recently used ingredients
- Separate section for activity materials (amber label)
- Group by: Vegetables → Dairy → Pantry → From activities

**Check-off:** tap checkbox → item dims + strikethrough
**Progress bar:** shows X of N checked when in-store mode

---

## 9. Me (`(app)/me.tsx`) — REBUILD

**Purpose:** Profile, kitchen preferences, saved items, settings.

**Layout:**
```
Me

[avatar] Kunj
         View profile →

── My kitchen ──
⚙️ Preferences        Diet, allergies, dislikes     >
👥 Family             Manage family members          >
🔧 Kitchen info       Pantry & tools                 >

── My favourites ──
🔖 Saved recipes      23 recipes                     >
⭐ Saved activities   18 activities                   >

── Settings ──
🔔 Notifications                                      >
❓ Help & support                                     >
```

**Preferences sheet:** diet, allergies, dislikes, cooking time max, cuisine preferences
**Family sheet:** add/edit family members (name, age)
**Saved recipes:** list of heart-saved recipes → tap → recipe-detail
**Saved activities:** list of heart-saved activities → tap → activity-detail

---

## Shared components

### MealCard
```
Props: dish: DishData, onPress: () => void
- White card, border radius 3xl
- Image top (aspect 4:3) with heart overlay
- Body: name (bold) · description · meta row (veg dot + Veg · time)
- AI pick badge on image if isAIPick
```

### ActivityCard (home row)
```
Props: activity: KidsActivitySuggestion, onPress, isSaved, onSave
- White card, same dimensions as MealCard
- Image top with heart overlay
- Body: name · description · age tag (amber)
```

### SkeletonCard
```
- Same dimensions as meal/activity card
- Animated opacity pulse (0.4 → 1 → 0.4, 700ms loop)
- backgroundColor: colors.borderChip
```

### FilterSheet (meal filters)
```
Sections: Time available (10/20/30 min) · Mood · Cuisine · Diet
Apply button · Clear all
```

### MaterialsSheet (activity materials)
```
Modal bottom sheet
- Missing items list with − qty + controls
- "You already have" list with ✓
- CTA: "Add [n] items to shopping list"
```

---

## Type reference

### DishData
```ts
interface DishData {
  name: string
  time: string          // "20 min"
  isVeg: boolean
  isAIPick?: boolean
  timeMinutes?: number
  moodTags?: string[]
  kidsRating?: 'loved' | 'liked' | 'neutral'
  allergyNote?: string
  cuisine?: string
}
```

### KidsActivitySuggestion (from @parentassist/types)
```ts
interface KidsActivitySuggestion {
  id: string
  name: string
  description: string
  ageMin: number
  ageMax: number
  timeMinutes: number
  messLevel: 'none' | 'light' | 'medium'
  supervisionLevel: 'independent' | 'light' | 'present'
  activityType: string
  parentContext?: string
  materialsNeeded: string    // comma-separated
  steps: { step: number, instruction: string, tip?: string }[]
  whyItWorks: string
  parentTips: string[]
  learningValue: string
  safetyNote: string
  parentInvolvement: 'solo' | 'minimal' | 'some_help' | 'together'
  parentInvolvementNote?: string
  culturalConnection?: string
  costAud?: string
}
```
