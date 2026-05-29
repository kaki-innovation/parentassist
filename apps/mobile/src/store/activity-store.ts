import { create } from 'zustand';
import type { KidsActivitySuggestion } from '@parentassist/types';

interface ActivityStoreState {
  activeActivity: KidsActivitySuggestion | null;
  setActiveActivity: (activity: KidsActivitySuggestion) => void;
  clearActiveActivity: () => void;
}

export const useActivityStore = create<ActivityStoreState>((set) => ({
  activeActivity: null,
  setActiveActivity: (activity) => set({ activeActivity: activity }),
  clearActiveActivity: () => set({ activeActivity: null }),
}));
