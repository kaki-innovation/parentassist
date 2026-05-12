import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DayFlow } from '@parentassist/types';

interface SavedPlan {
  id: string;
  planType: 'festival' | 'day_flow' | 'meal_week';
  planName: string;
  createdAt: string;
}

interface PlanState {
  dayFlow: DayFlow | null;
  dayFlowDate: string | null;
  savedPlans: SavedPlan[];

  setDayFlow: (flow: DayFlow, date: string) => void;
  clearDayFlow: () => void;
}

export const usePlanStore = create<PlanState>()(
  persist(
    (set) => ({
      dayFlow: null,
      dayFlowDate: null,
      savedPlans: [],

      setDayFlow: (dayFlow, dayFlowDate) => set({ dayFlow, dayFlowDate }),
      clearDayFlow: () => set({ dayFlow: null, dayFlowDate: null }),
    }),
    {
      name: 'parentassist-plans',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
