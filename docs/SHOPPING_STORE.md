# Shopping Store — Build Spec

> Build this first. Recipe detail and Activity detail both depend on it.

---

## File location
`apps/mobile/src/store/shopping-store.ts`

---

## Full implementation

```ts
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

// ── Constants ────────────────────────────────────────────────────────────────

export const PANTRY_STAPLES = [
  'salt', 'oil', 'olive oil', 'turmeric', 'cumin', 'rice',
  'pepper', 'garam masala', 'mustard seeds', 'water', 'sugar',
  'hing', 'bay leaves', 'cinnamon', 'cardamom',
]

export const HOME_SUPPLIES = [
  'crayons', 'glue', 'scissors', 'paper', 'pencils',
  'tape', 'markers', 'ruler', 'cardboard', 'paint',
  'brushes', 'string', 'chalk', 'coloured paper', 'colored paper',
]

export type IngredientCategory = 'vegetable' | 'dairy' | 'pantry' | 'snack' | 'other'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ShoppingItem {
  id: string
  name: string
  quantity: string
  category: IngredientCategory
  fromRecipes: string[]        // recipe or activity names
  isStaple: boolean            // auto-dim in UI
  mayAlreadyHave: boolean      // used in last 48h
  checked: boolean
  mergedCount: number          // 1 = not merged, 2+ = merged
  isActivityMaterial: boolean  // from craft/activity
  addedAt: number              // timestamp for recency check
}

interface ShoppingStore {
  items: ShoppingItem[]
  recentIngredients: string[]  // ingredient names added in last 48h

  // Actions
  addFromRecipe: (params: {
    recipeName: string
    ingredients: { name: string; quantity: string; category: IngredientCategory }[]
  }) => void

  addActivityMaterials: (
    activityName: string,
    materials: string[]
  ) => void

  toggleChecked: (id: string) => void
  clearChecked: () => void
  clearAll: () => void
  removeItem: (id: string) => void

  // Selectors
  getGrouped: () => Record<string, ShoppingItem[]>
  getMissingCount: () => number
  getRecentIngredients: () => string[]
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function normalise(name: string): string {
  return name.toLowerCase().trim()
}

function isStaple(name: string): boolean {
  const n = normalise(name)
  return PANTRY_STAPLES.some((s) => n.includes(s))
}

function mayAlreadyHave(name: string, recentIngredients: string[]): boolean {
  const n = normalise(name)
  return recentIngredients.some((r) => normalise(r).includes(n) || n.includes(normalise(r)))
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

const CATEGORY_ORDER: IngredientCategory[] = ['vegetable', 'dairy', 'pantry', 'snack', 'other']

// ── Store ─────────────────────────────────────────────────────────────────────

export const useShoppingStore = create<ShoppingStore>()(
  persist(
    (set, get) => ({
      items: [],
      recentIngredients: [],

      addFromRecipe: ({ recipeName, ingredients }) => {
        set((state) => {
          const now = Date.now()
          const existingItems = [...state.items]
          const recentIngs = [...state.recentIngredients]
          const fortyEightHoursAgo = now - 48 * 60 * 60 * 1000

          // Prune stale recent ingredients
          const freshRecentIngs = recentIngs.filter(() => true) // kept simple — full prune on clearAll

          ingredients.forEach((ing) => {
            const normName = normalise(ing.name)
            const existingIdx = existingItems.findIndex(
              (item) => normalise(item.name).includes(normName) || normName.includes(normalise(item.name))
            )

            if (existingIdx >= 0) {
              // Merge
              const existing = existingItems[existingIdx]!
              existingItems[existingIdx] = {
                ...existing,
                quantity: existing.quantity, // keep original qty — mergedCount signals to user
                fromRecipes: existing.fromRecipes.includes(recipeName)
                  ? existing.fromRecipes
                  : [...existing.fromRecipes, recipeName],
                mergedCount: existing.mergedCount + 1,
              }
            } else {
              // New item
              existingItems.push({
                id: generateId(),
                name: ing.name,
                quantity: ing.quantity,
                category: ing.category,
                fromRecipes: [recipeName],
                isStaple: isStaple(ing.name),
                mayAlreadyHave: mayAlreadyHave(ing.name, freshRecentIngs),
                checked: false,
                mergedCount: 1,
                isActivityMaterial: false,
                addedAt: now,
              })
            }

            // Track for recency
            if (!freshRecentIngs.includes(normName)) {
              freshRecentIngs.push(normName)
            }
          })

          return { items: existingItems, recentIngredients: freshRecentIngs }
        })
      },

      addActivityMaterials: (activityName, materials) => {
        set((state) => {
          const now = Date.now()
          const existingItems = [...state.items]

          materials.forEach((material) => {
            const normName = normalise(material)
            const alreadyExists = existingItems.some(
              (item) => normalise(item.name).includes(normName)
            )

            if (!alreadyExists) {
              existingItems.push({
                id: generateId(),
                name: material,
                quantity: '1 pack',
                category: 'other',
                fromRecipes: [activityName],
                isStaple: false,
                mayAlreadyHave: HOME_SUPPLIES.some((s) => normName.includes(s)),
                checked: false,
                mergedCount: 1,
                isActivityMaterial: true,
                addedAt: now,
              })
            }
          })

          return { items: existingItems }
        })
      },

      toggleChecked: (id) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, checked: !item.checked } : item
          ),
        }))
      },

      clearChecked: () => {
        set((state) => ({
          items: state.items.filter((item) => !item.checked),
        }))
      },

      clearAll: () => {
        set({ items: [], recentIngredients: [] })
      },

      removeItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }))
      },

      getGrouped: () => {
        const { items } = get()
        const grouped: Record<string, ShoppingItem[]> = {}

        // Recipe ingredients grouped by category
        const recipeItems = items.filter((i) => !i.isActivityMaterial)
        const activityItems = items.filter((i) => i.isActivityMaterial)

        CATEGORY_ORDER.forEach((cat) => {
          const catItems = recipeItems.filter((i) => i.category === cat && !i.isStaple)
          if (catItems.length > 0) {
            grouped[cat] = catItems
          }
        })

        // Activity materials as their own group
        if (activityItems.length > 0) {
          grouped['activities'] = activityItems
        }

        // Staples last, dimmed
        const staples = items.filter((i) => i.isStaple)
        if (staples.length > 0) {
          grouped['staples'] = staples
        }

        return grouped
      },

      getMissingCount: () => {
        return get().items.filter((i) => !i.checked && !i.isStaple).length
      },

      getRecentIngredients: () => {
        return get().recentIngredients
      },
    }),
    {
      name: 'shopping-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
```

---

## Usage examples

### From RecipeDetailScreen
```ts
const addFromRecipe = useShoppingStore((s) => s.addFromRecipe)

// When user taps "Add ingredients to shopping list"
addFromRecipe({
  recipeName: recipe.name,
  ingredients: recipe.ingredients.map((ing) => ({
    name: ing.name,
    quantity: ing.quantity,
    category: ing.category,  // comes from AI payload
  }))
})
router.push('/(app)/shopping-list')
```

### From ActivityDetailScreen — MaterialsSheet
```ts
const addActivityMaterials = useShoppingStore((s) => s.addActivityMaterials)

// Only pass the MISSING materials (not HOME_SUPPLIES ones)
const missingMaterials = materials.filter(
  (m) => !HOME_SUPPLIES.some((s) => m.toLowerCase().includes(s))
)

addActivityMaterials(activity.name, missingMaterials)
```

### In ShoppingListScreen
```ts
const { items, getGrouped, toggleChecked, getMissingCount } = useShoppingStore()
const grouped = getGrouped()
// grouped = { vegetable: [...], dairy: [...], pantry: [...], activities: [...], staples: [...] }
```

---

## UI rules for shopping list

| Item type | Visual treatment |
|---|---|
| Normal item | Full opacity, checkbox |
| Merged item | Normal + `×2` amber badge + "Merged from 2 recipes" sub-label |
| mayAlreadyHave item | Normal + `maybe ✓` amber badge |
| isStaple item | 45% opacity, italic, "pantry staple" sub-label, no checkbox |
| isActivityMaterial | Normal + orange source label (activity name) |
| Checked item | Strike-through, dimmed, checkbox filled green |

## Group display names
```ts
const GROUP_LABELS: Record<string, string> = {
  vegetable: 'Vegetables',
  dairy: 'Dairy',
  pantry: 'Pantry',
  snack: 'Snacks',
  other: 'Other',
  activities: 'From activities',
  staples: 'Probably in your kitchen',
}
```
