import { create } from 'zustand';

export interface PaywallContext {
  trigger: 'daily_limit' | 'feature_gate' | 'festival_urgency' | 'usage_milestone';
  callsUsed?: number;
  callsLimit?: number;
  resetsAt?: string;
  featureName?: string;
  paywallCopy?: string;
}

export interface FallbackSuggestion {
  name: string;
  description: string;
  timeMinutes: number;
}

interface SubscriptionState {
  paywallContext: PaywallContext | null;
  fallbackSuggestions: FallbackSuggestion[];

  setPaywallContext: (ctx: PaywallContext) => void;
  setFallbackSuggestions: (suggestions: FallbackSuggestion[]) => void;
  clearPaywallContext: () => void;
}

export const useSubscriptionStore = create<SubscriptionState>((set) => ({
  paywallContext: null,
  fallbackSuggestions: [],

  setPaywallContext: (paywallContext) => set({ paywallContext }),
  setFallbackSuggestions: (fallbackSuggestions) => set({ fallbackSuggestions }),
  clearPaywallContext: () => set({ paywallContext: null }),
}));
