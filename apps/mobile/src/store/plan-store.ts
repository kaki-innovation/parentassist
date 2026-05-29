import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DayFlow, KidsActivitySuggestion } from '@parentassist/types';

// ── Legacy types (kept for backward compat until screens are rebuilt) ─────────

interface SavedPlan {
  id: string;
  planType: 'festival' | 'day_flow' | 'meal_week';
  planName: string;
  createdAt: string;
}

export interface MealSlot {
  id: string;
  name: string;
  timeMinutes: number;
  diet: string;
  mealType: string;
}

export interface ShoppingItem {
  id: string;
  item: string;
  quantity: string;
}

// ── New types ─────────────────────────────────────────────────────────────────

export interface PlanItem {
  id: string;
  type: 'meal' | 'activity' | 'event';
  name: string;
  timeSlot: 'morning' | 'afternoon' | 'evening';
  scheduledTime?: string;
  durationMinutes: number;
  servings?: number;
  ageRange?: string;
  typeBadge: 'Breakfast' | 'Lunch' | 'Dinner' | 'Activity' | 'Snack';
  imageQuery?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

function mealTypeBadge(mealType: string): PlanItem['typeBadge'] {
  const t = mealType.toLowerCase();
  if (t === 'breakfast') return 'Breakfast';
  if (t === 'lunch') return 'Lunch';
  if (t === 'dinner') return 'Dinner';
  if (t === 'snack') return 'Snack';
  return 'Lunch';
}

// ── State interface ───────────────────────────────────────────────────────────

interface PlanState {
  // New flat items array — Today screen (Step 7) reads from here
  items: PlanItem[];

  // Legacy state — kept until today.tsx / festivals.tsx are rebuilt
  dayFlow: DayFlow | null;
  dayFlowDate: string | null;
  savedPlans: SavedPlan[];
  afternoonActivity: KidsActivitySuggestion | null;
  afternoonActivityDate: string | null;
  morningMeal: MealSlot | null;
  afternoonMeal: MealSlot | null;
  eveningMeal: MealSlot | null;
  shoppingList: ShoppingItem[] | null;
  shoppingListFestival: string | null;

  // New actions
  addMeal: (params: {
    name: string;
    timeSlot: 'morning' | 'afternoon' | 'evening';
    durationMinutes: number;
    servings?: number;
    typeBadge: PlanItem['typeBadge'];
    imageQuery?: string;
  }) => void;
  addActivity: (params: {
    name: string;
    timeSlot: 'morning' | 'afternoon' | 'evening';
    durationMinutes: number;
    ageRange?: string;
    imageQuery?: string;
  }) => void;
  removeItem: (id: string) => void;
  clearAll: () => void;

  // Legacy actions — dual-write into items[] + legacy slots
  setDayFlow: (flow: DayFlow, date: string) => void;
  clearDayFlow: () => void;
  setAfternoonActivity: (activity: KidsActivitySuggestion) => void;
  clearAfternoonActivity: () => void;
  setMorningMeal: (meal: MealSlot) => void;
  setAfternoonMeal: (meal: MealSlot) => void;
  setEveningMeal: (meal: MealSlot) => void;
  clearMorningMeal: () => void;
  clearAfternoonMeal: () => void;
  clearEveningMeal: () => void;
  setShoppingList: (items: ShoppingItem[], festivalName: string) => void;
  clearShoppingList: () => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const usePlanStore = create<PlanState>()(
  persist(
    (set, get) => ({
      items: [],

      // Legacy initial state
      dayFlow: null,
      dayFlowDate: null,
      savedPlans: [],
      afternoonActivity: null,
      afternoonActivityDate: null,
      morningMeal: null,
      afternoonMeal: null,
      eveningMeal: null,
      shoppingList: null,
      shoppingListFestival: null,

      // ── New actions ────────────────────────────────────────────────────────

      addMeal: ({ name, timeSlot, durationMinutes, servings, typeBadge, imageQuery }) => {
        set((state) => ({
          items: [
            ...state.items,
            {
              id: generateId(),
              type: 'meal',
              name,
              timeSlot,
              durationMinutes,
              servings,
              typeBadge,
              imageQuery,
            },
          ],
        }));
      },

      addActivity: ({ name, timeSlot, durationMinutes, ageRange, imageQuery }) => {
        set((state) => ({
          items: [
            ...state.items,
            {
              id: generateId(),
              type: 'activity',
              name,
              timeSlot,
              durationMinutes,
              ageRange,
              typeBadge: 'Activity',
              imageQuery,
            },
          ],
        }));
      },

      removeItem: (id) => {
        set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
      },

      clearAll: () => {
        set({ items: [] });
      },

      // ── Legacy actions (dual-write) ────────────────────────────────────────

      setDayFlow: (dayFlow, dayFlowDate) => set({ dayFlow, dayFlowDate }),
      clearDayFlow: () => set({ dayFlow: null, dayFlowDate: null }),

      setAfternoonActivity: (activity) => {
        const { addActivity } = get();
        // Remove any existing afternoon activity from items[]
        set((state) => ({
          afternoonActivity: activity,
          afternoonActivityDate: todayString(),
          items: state.items.filter(
            (i) => !(i.type === 'activity' && i.timeSlot === 'afternoon')
          ),
        }));
        addActivity({
          name: activity.name,
          timeSlot: 'afternoon',
          durationMinutes: activity.timeMinutes ?? 45,
          ageRange: `Ages ${activity.ageMin}–${activity.ageMax}`,
          imageQuery: activity.name,
        });
      },

      clearAfternoonActivity: () => {
        set((state) => ({
          afternoonActivity: null,
          afternoonActivityDate: null,
          items: state.items.filter(
            (i) => !(i.type === 'activity' && i.timeSlot === 'afternoon')
          ),
        }));
      },

      setMorningMeal: (meal) => {
        const { addMeal } = get();
        set((state) => ({
          morningMeal: meal,
          items: state.items.filter(
            (i) => !(i.type === 'meal' && i.timeSlot === 'morning')
          ),
        }));
        addMeal({
          name: meal.name,
          timeSlot: 'morning',
          durationMinutes: meal.timeMinutes,
          typeBadge: mealTypeBadge(meal.mealType),
          imageQuery: meal.name,
        });
      },

      setAfternoonMeal: (meal) => {
        const { addMeal } = get();
        set((state) => ({
          afternoonMeal: meal,
          items: state.items.filter(
            (i) => !(i.type === 'meal' && i.timeSlot === 'afternoon')
          ),
        }));
        addMeal({
          name: meal.name,
          timeSlot: 'afternoon',
          durationMinutes: meal.timeMinutes,
          typeBadge: mealTypeBadge(meal.mealType),
          imageQuery: meal.name,
        });
      },

      setEveningMeal: (meal) => {
        const { addMeal } = get();
        set((state) => ({
          eveningMeal: meal,
          items: state.items.filter(
            (i) => !(i.type === 'meal' && i.timeSlot === 'evening')
          ),
        }));
        addMeal({
          name: meal.name,
          timeSlot: 'evening',
          durationMinutes: meal.timeMinutes,
          typeBadge: mealTypeBadge(meal.mealType),
          imageQuery: meal.name,
        });
      },

      clearMorningMeal: () => {
        set((state) => ({
          morningMeal: null,
          items: state.items.filter(
            (i) => !(i.type === 'meal' && i.timeSlot === 'morning')
          ),
        }));
      },

      clearAfternoonMeal: () => {
        set((state) => ({
          afternoonMeal: null,
          items: state.items.filter(
            (i) => !(i.type === 'meal' && i.timeSlot === 'afternoon')
          ),
        }));
      },

      clearEveningMeal: () => {
        set((state) => ({
          eveningMeal: null,
          items: state.items.filter(
            (i) => !(i.type === 'meal' && i.timeSlot === 'evening')
          ),
        }));
      },

      setShoppingList: (items, festivalName) =>
        set({ shoppingList: items, shoppingListFestival: festivalName }),
      clearShoppingList: () =>
        set({ shoppingList: null, shoppingListFestival: null }),
    }),
    {
      name: 'parentassist-plans',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
