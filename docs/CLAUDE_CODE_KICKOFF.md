# Claude Code — Session Kickoff Template

> Copy the relevant block below and paste it as your FIRST message in every Claude Code session.
> Claude Code will read the docs and know exactly where to pick up.

---

## 🚀 Standard session start (use this every time)

```
Read docs/CLAUDE.md, docs/BUILD_ORDER.md, and docs/COLOURS.md before doing anything else.

Project: ParentAssist — React Native + Expo SDK 54, Fastify API, Supabase, Claude AI
Dev setup: iPhone on Expo Go, Mac IP 192.168.68.108:3001

We are on Step [N] of the build order. 

Last session completed:
- [brief bullet of what was done]

Today's goal:
- [what you want to build this session]

Before writing any code:
1. Read the relevant screen spec in docs/SCREENS.md
2. Check docs/COLOURS.md for exact token names
3. Show me a brief plan (files to change, key decisions) before making edits
```

---

## 📋 Per-step kickoff messages (copy the one you need)

---

### Step 1 · Tab bar update

```
Read docs/CLAUDE.md and docs/BUILD_ORDER.md.

Task: Update the tab bar to 4 tabs — remove Kids tab.

File: apps/mobile/app/(app)/_layout.tsx

Change to: Home (index) · Today · Festivals · Me
Icons: home · calendar · confetti · user
Colours: navActive = colors.navActive (#537D72), navInactive = colors.navInactive (#7A6A5E)
Background: colors.navBackground (#FDFCFA) — seamless, no top border

Show me the current file first, then propose the change.
```

---

### Step 2 · shopping-store

```
Read docs/CLAUDE.md, docs/SHOPPING_STORE.md, and docs/COLOURS.md.

Task: Build the shopping store from scratch.

File: apps/mobile/src/store/shopping-store.ts

The full implementation spec is in docs/SHOPPING_STORE.md — follow it exactly.
Key exports needed: useShoppingStore, PANTRY_STAPLES, HOME_SUPPLIES

After writing the file, check if AsyncStorage is already installed:
  cat apps/mobile/package.json | grep async-storage

If not installed, tell me the install command before proceeding.
```

---

### Step 3 · plan-store

```
Read docs/CLAUDE.md and docs/ARCHITECTURE.md (plan-store section).

Task: Build the plan store.

File: apps/mobile/src/store/plan-store.ts

The existing file may have partial content — read it first:
  cat apps/mobile/src/store/plan-store.ts

Build the full store per the spec in ARCHITECTURE.md.
Must keep backward compat: setAfternoonActivity() still works (used by ActivityDetailScreen).
```

---

### Step 4 · Home screen rebuild

```
Read docs/CLAUDE.md, docs/SCREENS.md (Home section), and docs/COLOURS.md.

Task: Rebuild the Home screen with infinite horizontal scroll rows.

Files to read first:
  cat apps/mobile/app/(app)/index.tsx
  cat apps/mobile/src/hooks/useAISuggestions.ts
  cat apps/mobile/src/hooks/useKidsActivities.ts
  cat apps/mobile/src/components/home/MealCard.tsx

Key changes:
1. Replace 2-column grid → FlatList horizontal for meal row
2. Add activity row (new horizontal FlatList using useKidsActivities)
3. White card design — use palette.white (#FFFFFF) for card body, NOT colors.bgSurface
4. Remove time badge from image — time goes in meta row below only
5. Pool pattern: AI returns 10-12 items, pop from pool on scroll
6. Cart icon in header with badge (reads shopping-store.getMissingCount())
7. Separate "Try different" and "New activity" refresh buttons

Show me a plan before writing any code.
```

---

### Step 5 · Recipe Detail rebuild

```
Read docs/CLAUDE.md, docs/SCREENS.md (Recipe Detail section), and docs/COLOURS.md.

Task: Rebuild RecipeDetailScreen with tabs + ingredients + servings adjuster.

Files to read first:
  cat apps/mobile/src/screens/RecipeDetailScreen.tsx
  cat apps/mobile/src/store/recipe-store.ts

Key changes:
1. Hero image taller (~220px), status bar overlaid on image
2. Back (circular dark), heart + share top right (circular dark)
3. 4-column meta row: Time · Level · Diet · Serves
4. Two CTAs: "Add ingredients to shopping list" (primary) + "Add to Today" (outline)
5. Tab switcher: Ingredients | Method
6. Ingredients tab: servings adjuster (scales quantities) + ingredient list
7. Method tab: numbered steps
8. REMOVE: voice cook button entirely (no placeholder)
9. Wire "Add ingredients" CTA to useShoppingStore.addFromRecipe()

Show me the current file first, then a plan before writing.
```

---

### Step 6 · Activity Detail update

```
Read docs/CLAUDE.md, docs/SCREENS.md (Activity Detail section), and docs/COLOURS.md.

Task: Surgical update to ActivityDetailScreen — smart materials + missing items sheet.

File: apps/mobile/src/screens/ActivityDetailScreen.tsx

Read the current file first, then make ONLY these changes:

REMOVE:
- materialsGrid (2-col icon grid) → replace with smart split
- Save button in ctaRow → replace with "Add missing items" tertiary link

ADD:
- HOME_SUPPLIES constant at top of file
- Smart materials split: "Probably at home" (dimmed ✓) vs "Optional extras"  
- "Add missing items" amber card (conditional, only if missing items exist)
- MaterialsSheet modal component
- useShoppingStore import + addActivityMaterials call
- materialsSheetOpen state

KEEP EVERYTHING ELSE EXACTLY AS-IS.

Show me a diff plan before making any edits.
```

---

### Step 7 · Today screen

```
Read docs/CLAUDE.md and docs/SCREENS.md (Today section).

Task: Build Today screen from scratch.

File: apps/mobile/app/(app)/today.tsx

Read plan-store first:
  cat apps/mobile/src/store/plan-store.ts

Layout: top bar → hero text → Morning/Afternoon/Evening timeline slots
Each card: thumbnail + time + name + type badge + duration + three-dot menu
Bottom: "Need from store" bar linking to shopping-list

Type badge colours (from theme):
  Breakfast: background #FEF3C7, text #92400E
  Lunch:     background #D1FAE5, text #065F46
  Dinner:    background #EDE9FE, text #5B21B6
  Activity:  background #DBEAFE, text #1E40AF

Show me a plan first.
```

---

### Step 8 · Shopping List screen

```
Read docs/CLAUDE.md, docs/SCREENS.md (Shopping List section), and docs/COLOURS.md.

Task: Build the Shopping List screen.

File: apps/mobile/app/(app)/shopping-list.tsx

Read shopping-store first:
  cat apps/mobile/src/store/shopping-store.ts

Layout: header → summary card → "you may already have" banner → 
        grouped items (Vegetables/Dairy/Pantry/From activities) → 
        dimmed staples → view recipes CTA + share button

Smart features to implement:
- Pantry staples auto-dimmed (opacity 0.45, italic)
- Merged badge (×2 in primaryLight bg)
- "maybe ✓" badge (amber) for recently used
- Activity items in separate amber-labelled section
- Check-off with strikethrough + green checkbox
- Progress bar when items are being checked

Show me a plan first.
```

---

### Step 9 · Festivals rebuild

```
Read docs/CLAUDE.md and docs/SCREENS.md (Festivals section).

Task: Rebuild the festivals screen + build festival-detail + festival-plan.

Files:
  cat apps/mobile/app/(app)/festivals.tsx     (read current)
  
New files to create:
  apps/mobile/app/(app)/festival-detail.tsx   (4-tab guide)
  apps/mobile/app/(app)/festival-plan.tsx     (plan + add all to Today)

Start with festivals.tsx rebuild, then proceed to the new screens.
Show me a plan for all three before writing any code.
```

---

### Step 10 · Me screen

```
Read docs/CLAUDE.md and docs/SCREENS.md (Me section).

Task: Rebuild the Me/Profile screen.

File: apps/mobile/app/(app)/me.tsx

Read current file first:
  cat apps/mobile/app/(app)/me.tsx

Sections: Profile → My kitchen → My favourites → Settings
Each row: icon (primaryLight bg circle) + title + subtitle + chevron right

Saved recipes/activities rows link to lists of heart-saved items.
Preferences row opens a sheet for diet/allergies/cuisine/cooking time.
```

---

### Polish session

```
Read docs/CLAUDE.md.

Task: Polish pass — remove debug logs + verify model.

1. Remove all console.log statements from API routes (keep console.error):
   grep -rn "console.log" apps/api/src/routes/

2. Verify model is claude-sonnet-4-5 (not haiku) in all API route files:
   grep -rn "claude-" apps/api/src/routes/

3. Verify recipe-summary route has max_tokens: 2048 and timeout 30s:
   cat apps/api/src/routes/ai/recipe-summary.ts

Show me findings before making any changes.
```

---

## 🧠 Tips for working with Claude Code effectively

**Always read before writing**
Start every task with: "Read [file] first, then propose a plan before making changes."
Claude Code is fast — slow it down slightly to avoid surprises.

**One file at a time**
Don't ask Claude Code to change 5 files at once. Do them sequentially.
Easier to review, easier to revert if something breaks.

**Test on iPhone after each step**
After each major file change:
```
Run: npx expo start --clear
Check: does it compile? Any red screen errors?
Test: the specific feature you just built
```

**Use git checkpoints**
Before any major rebuild:
```
git add -A && git commit -m "checkpoint before [screen] rebuild"
```
If something goes wrong, you can always come back.

**When Claude Code gets confused**
Paste this reset:
```
Stop. Read docs/CLAUDE.md again from the top.
We use palette.white (not colors.bgSurface) for card bodies.
We have 4 tabs: Home · Today · Festivals · Me (no Kids tab).
Now continue with: [your task]
```

**Checking what's broken**
```
Show me all TypeScript errors:
  cd apps/mobile && npx tsc --noEmit 2>&1 | head -50
```

---

## 📁 Docs map (what each file covers)

| File | Use it when... |
|---|---|
| `docs/CLAUDE.md` | Starting any session — full product context |
| `docs/ARCHITECTURE.md` | Building stores, hooks, API routes |
| `docs/SCREENS.md` | Building any specific screen |
| `docs/SHOPPING_STORE.md` | Building shopping-store.ts (Step 2) |
| `docs/BUILD_ORDER.md` | Checking what to build next + dependencies |
| `docs/COLOURS.md` | Any time you're styling — exact token reference |

---

## ⚡ Quick reference — most used tokens

```ts
// Import
import { palette, colors, fonts, fontSizes, radius, space, shadows, components } from '@parentassist/config'

// Card body white (NEW)
backgroundColor: palette.white            // #FFFFFF

// Screen background
backgroundColor: colors.bgApp             // #FDFCFA

// Sheets + modals
backgroundColor: colors.bgSurface         // #FFFCF7

// Primary button
backgroundColor: colors.primary           // #537D72

// Accent / coral
backgroundColor: colors.accent            // #E97155

// Text
color: colors.textPrimary                 // #2E2925
color: colors.textSecondary               // #7A6A5E

// Card border
borderColor: colors.borderChip            // #D4E5DA

// Fonts
fontFamily: fonts.bodyMed                 // DMSans_500Medium
fontFamily: fonts.body                    // DMSans_400Regular
```
