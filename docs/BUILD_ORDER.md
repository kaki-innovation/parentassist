# ParentAssist — Build Order

> Follow this sequence. Each step unblocks the next.

---

## Phase 1 — Foundation (stores + nav)

### Step 1 · Tab bar update
**File:** `apps/mobile/app/(app)/_layout.tsx`

Remove Kids tab. Update to 4 tabs:
```
Home (index) | Today | Festivals | Me
```

Icons: `home` · `calendar` · `confetti` · `user`

---

### Step 2 · shopping-store
**File:** `apps/mobile/src/store/shopping-store.ts`

Full spec in `SHOPPING_STORE.md`. Build this first — Recipe detail and Activity detail depend on it.

Key exports: `useShoppingStore`, `PANTRY_STAPLES`, `HOME_SUPPLIES`

---

### Step 3 · plan-store
**File:** `apps/mobile/src/store/plan-store.ts`

```ts
interface PlanItem {
  id: string
  type: 'meal' | 'activity' | 'event'
  name: string
  timeSlot: 'morning' | 'afternoon' | 'evening'
  scheduledTime?: string
  durationMinutes: number
  servings?: number
  ageRange?: string
  typeBadge: 'Breakfast' | 'Lunch' | 'Dinner' | 'Activity' | 'Snack'
  imageQuery?: string
}

// Actions: addMeal, addActivity, removeItem, clearAll
// Legacy: setAfternoonActivity (kept for backward compat)
```

---

## Phase 2 — Core screens

### Step 4 · Home screen
**File:** `apps/mobile/app/(app)/index.tsx`

Full rebuild. Key changes from current:
- Replace 2-column grid → `FlatList horizontal` for each row
- White card design (MealCard + ActivityCard components)
- Pool pattern for infinite scroll
- Activity row added (uses `useKidsActivities`)
- Cart icon in header (reads `shopping-store.getMissingCount()`)
- Festival strip (reads `user-store.upcomingFestival`)
- Separate "Try different" / "New activity" refresh buttons

**MealCard changes:**
- Card body: `backgroundColor: palette.white` (`#FFFFFF`) — import `palette` from `@parentassist/config`
- Card border: `borderWidth: 0.5, borderColor: colors.borderChip` (`#D4E5DA`)
- Image top (4:3 aspect ratio), heart icon overlay top-right on image only
- White body below image: name (bold) · description · veg dot + time meta row
- Remove time badge FROM image — time lives in meta row below only
- Note: `colors.bgSurface` = `#FFFCF7` (warmWhite) — do NOT use for card bodies

**New ActivityCard for home row:**
- Same `palette.white` card body + `colors.borderChip` border
- Image top, heart icon overlay
- White body: name · description · age tag (`colors.accentLight` bg, `colors.accentDark` text)

---

### Step 5 · Recipe Detail
**File:** `apps/mobile/src/screens/RecipeDetailScreen.tsx`

Full rebuild. Key changes:
- Hero image taller (~220px), status bar overlaid on image
- Back button: circular dark → `router.back()`
- Heart + Share icons top right (circular dark)
- 4-column meta row below hero (Time · Level · Diet · Serves)
- Short description text
- Two CTAs: "Add ingredients to shopping list" (primary) + "Add to Today" (outline)
- Tab switcher: Ingredients | Method
- Ingredients tab: servings adjuster that scales quantities + ingredient list
- Method tab: numbered steps
- Remove: voice cook button, cross-link buttons, "full recipe" CTA

**Shopping list wiring:**
```ts
// On "Add ingredients to shopping list" tap:
addFromRecipe({ recipeName: recipe.name, ingredients: recipe.ingredients })
router.push('/(app)/shopping-list')
```

---

### Step 6 · Activity Detail (surgical update)
**File:** `apps/mobile/src/screens/ActivityDetailScreen.tsx`

See change map in session. Surgical changes only:

**Remove:**
- Materials grid (2-col icon grid) → replace with smart split
- Save button in ctaRow → replace with "Add missing items" tertiary link

**Add:**
- `HOME_SUPPLIES` constant (top of file)
- Smart materials split component
- "Add missing items" amber card (conditional on missing items)
- `MaterialsSheet` modal component
- `useShoppingStore` import + `addActivityMaterials` call
- `materialsSheetOpen` state

**Keep everything else exactly as-is.**

---

## Phase 3 — New screens

### Step 7 · Today screen
**File:** `apps/mobile/app/(app)/today.tsx`

Full build. See SCREENS.md for layout spec.

Data: reads from `plan-store.items`
Groups into: morning (5am–12pm) · afternoon (12pm–6pm) · evening (6pm–11pm)

---

### Step 8 · Shopping List screen
**File:** `apps/mobile/app/(app)/shopping-list.tsx`

Full build. See SCREENS.md for layout spec.

Data: reads from `shopping-store.getGrouped()`

---

### Step 9 · Festivals rebuild
**File:** `apps/mobile/app/(app)/festivals.tsx`

Rebuild existing screen with hero card pattern.

---

### Step 10 · Festival Detail
**File:** `apps/mobile/app/(app)/festival-detail.tsx`

New screen. 4 tabs: Recipes · Traditions · Decor · Checklist

---

### Step 11 · Festival Plan
**File:** `apps/mobile/app/(app)/festival-plan.tsx`

New screen. Add recipes + activities → "Add all to Today" CTA.

---

### Step 12 · Me screen
**File:** `apps/mobile/app/(app)/me.tsx`

Rebuild with new sections: My kitchen · My favourites · Settings

---

## Phase 4 — Polish

### Step 13 · Remove debug console.logs
```bash
# In apps/api/src/routes/ai/
# Remove all console.log statements (keep console.error)
```

### Step 14 · Model upgrade (if not done)
`claude-haiku-4-5-20251001` → `claude-sonnet-4-5`

### Step 15 · iPhone testing
1. Open any recipe card → confirm steps load (max_tokens fix)
2. Check API terminal for `[redis] connected`
3. Test infinite scroll on Home meal row
4. Test infinite scroll on Home activity row
5. Test "Add ingredients" flow → shopping list
6. Test "Add to Today" flow → today screen

---

## Dependency graph

```
shopping-store ──────────────────────────┐
plan-store ────────────────────────────┐ │
                                       ↓ ↓
_layout.tsx (tabs)                  RecipeDetail
    ↓                               ActivityDetail
Home (index)                            ↓
    ├── MealCard ──→ RecipeDetail    ShoppingList
    └── ActivityCard → ActivityDetail    ↑
                                     Today ──→ ShoppingList
                                     Festivals → FestivalDetail → FestivalPlan → Today
```

---

## Colour palette reminder

**DO NOT change any colour tokens.** All existing `colors.*` values stay.

New white card pattern:
```ts
// Card body background
backgroundColor: colors.bgSurface  // or '#ffffff' if bgSurface is white in config
// If bgSurface is not white, use:
backgroundColor: '#ffffff'  // ONLY for card body, nowhere else
```

Check `@parentassist/config` to confirm which token maps to white for card bodies.
