import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FestivalPlan } from '@parentassist/types';
import type { FestivalId } from '@parentassist/config';

interface FestivalState {
  selectedFestivalKey: FestivalId;
  festivalPlan: FestivalPlan | null;
  savedPlanId: string | null;
  /** Shopping item checkbox state — keyed by item id */
  shoppingChecked: Record<string, boolean>;

  setSelectedFestival: (key: FestivalId) => void;
  setFestivalPlan: (plan: FestivalPlan, savedPlanId: string) => void;
  clearFestivalPlan: () => void;
  toggleShoppingItem: (itemId: string) => void;
  clearShoppingList: () => void;
}

export const useFestivalStore = create<FestivalState>()(
  persist(
    (set, get) => ({
      selectedFestivalKey: 'diwali',
      festivalPlan: null,
      savedPlanId: null,
      shoppingChecked: {},

      setSelectedFestival: (key) =>
        set({ selectedFestivalKey: key }),

      setFestivalPlan: (festivalPlan, savedPlanId) =>
        set({ festivalPlan, savedPlanId }),

      clearFestivalPlan: () =>
        set({ festivalPlan: null, savedPlanId: null }),

      toggleShoppingItem: (itemId) => {
        const current = get().shoppingChecked;
        set({ shoppingChecked: { ...current, [itemId]: !current[itemId] } });
      },

      clearShoppingList: () => set({ shoppingChecked: {} }),
    }),
    {
      name: 'parentassist-festivals',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
