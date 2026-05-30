import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useUserStore } from '../store/user-store';
import { useFilterStore } from '../store/filter-store';
import { useSubscriptionStore, type PaywallContext, type FallbackSuggestion } from '../store/subscription-store';
import { apiPost } from '../services/api-client';
import type { DishData } from '../components/home/MealCard';

// ── API response types ────────────────────────────────────────────────────────

interface AISuggestion {
  id: string;
  name: string;
  description: string;
  timeMinutes: number;
  servings: number;
  diet: 'veg' | 'nonveg' | 'vegan' | 'egg';
  difficulty: 'easy' | 'medium';
  kidsRating: 'loved' | 'liked' | 'neutral';
  mainIngredients: string[];
  allergyNote: string;
  moodTags: string[];
  spiceNote: string;
  spiceAdjustable: boolean;
  whyRecommended: string;
  cuisine?: string;
}

type MealSuggestionsResponse =
  | {
      success: true;
      fromCache: boolean;
      promptVersion: string;
      suggestions: AISuggestion[];
      contextNote: string;
    }
  | {
      success: false;
      error: 'free_tier_limit';
      requestId: string;
      paywall: PaywallContext;
      fallbackSuggestions: FallbackSuggestion[];
    }
  | {
      success: false;
      error: 'ai_unavailable';
      requestId: string;
      fallbackSuggestions: FallbackSuggestion[];
    };

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface UseAISuggestionsResult {
  aiDishes: DishData[] | undefined;
  contextNote: string | undefined;
  isLoading: boolean;
  hasAIData: boolean;
  refresh: () => void;
}

export function useAISuggestions(): UseAISuggestionsResult {
  const session = useUserStore((s) => s.session);

  const mealType = useFilterStore((s) => s.mealType);
  const diet = useFilterStore((s) => s.diet);
  const timeFilter = useFilterStore((s) => s.timeFilter);
  const mood = useFilterStore((s) => s.mood);
  const spiceOverride = useFilterStore((s) => s.spiceOverride);
  const selectedCuisine = useFilterStore((s) => s.selectedCuisine);
  const refreshCount = useFilterStore((s) => s.refreshCount);
  const incrementRefresh = useFilterStore((s) => s.incrementRefresh);

  const setPaywallContext = useSubscriptionStore((s) => s.setPaywallContext);
  const setFallbackSuggestions = useSubscriptionStore((s) => s.setFallbackSuggestions);

  // Fire immediately on mount — skeleton cards show while loading
  const [enabled, setEnabled] = useState(true);

  // Whether the pending/next query should bypass the server cache
  const isRefreshRef = useRef(false);

  // Debounced filter snapshot — changes after 800ms idle
  const [debouncedFilters, setDebouncedFilters] = useState({
    mealType,
    diet,
    timeFilter,
    mood,
    spiceOverride,
    selectedCuisine,
  });

  // Nonce increments on every manual refresh to ensure a new query fires
  const [refreshNonce, setRefreshNonce] = useState(0);

  const isMounted = useRef(false);
  const prevCuisineRef = useRef(selectedCuisine);

  // Debounce filter changes — skip the very first render
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    // Bypass server Redis cache when cuisine changes — we need a fresh Claude call
    const cuisineChanged = selectedCuisine !== prevCuisineRef.current;
    if (__DEV__) {
      console.log('[useAISuggestions] filter change →', {
        mealType, diet, timeFilter, mood, spiceOverride, selectedCuisine,
        cuisineChanged,
        prevCuisine: prevCuisineRef.current,
      });
    }
    prevCuisineRef.current = selectedCuisine;
    isRefreshRef.current = cuisineChanged;
    const t = setTimeout(() => {
      setDebouncedFilters({ mealType, diet, timeFilter, mood, spiceOverride, selectedCuisine });
      setEnabled(true);
    }, 200);
    return () => clearTimeout(t);
  }, [mealType, diet, timeFilter, mood, spiceOverride, selectedCuisine]);

  const refresh = useCallback(() => {
    isRefreshRef.current = true;
    incrementRefresh();
    setRefreshNonce((n) => n + 1);
    setEnabled(true);
  }, [incrementRefresh]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['meal-suggestions', debouncedFilters, refreshNonce],
    queryFn: async (): Promise<MealSuggestionsResponse> => {
      if (!session?.access_token) throw new Error('No session');

      if (__DEV__) {
        console.log('[useAISuggestions] → API call', {
          mealType: debouncedFilters.mealType,
          selectedCuisine: debouncedFilters.selectedCuisine,
          diet: debouncedFilters.diet,
          timeFilter: debouncedFilters.timeFilter,
          mood: debouncedFilters.mood,
          regenerate: isRefreshRef.current,
          refreshNonce,
        });
      }

      const response = await apiPost<MealSuggestionsResponse>(
        '/ai/meal-suggestions',
        {
          mealType: debouncedFilters.mealType,
          mood: debouncedFilters.mood || undefined,
          timeFilter: debouncedFilters.timeFilter,
          diet: debouncedFilters.diet || undefined,
          spiceOverride: debouncedFilters.spiceOverride ?? undefined,
          selectedCuisine: debouncedFilters.selectedCuisine ?? undefined,
          count: 7,
          refreshCount,
          regenerate: isRefreshRef.current,
        },
        session.access_token,
      );

      if (__DEV__) {
        if (response.success) {
          console.log('[useAISuggestions] ← response', {
            fromCache: response.fromCache,
            promptVersion: response.promptVersion,
            count: response.suggestions.length,
            cuisines: response.suggestions.map((s) => s.cuisine),
            names: response.suggestions.map((s) => s.name),
          });
        } else {
          console.warn('[useAISuggestions] ← error response', response.error);
        }
      }

      // 402 — daily limit reached
      if (!response.success && response.error === 'free_tier_limit') {
        setPaywallContext(response.paywall);
        setFallbackSuggestions(response.fallbackSuggestions);
        Alert.alert(
          "You've used today's AI suggestions",
          response.paywall.paywallCopy ??
            "Upgrade to Premium for unlimited meal ideas every day.",
          [{ text: 'OK' }],
        );
        return response;
      }

      // 503 — AI unavailable, fallbacks in response
      if (!response.success && response.error === 'ai_unavailable') {
        setFallbackSuggestions(response.fallbackSuggestions);
        return response;
      }

      return response;
    },
    enabled: enabled && !!session,
    staleTime: 0,      // 2 hours — matches server cache TTL
    gcTime: 4 * 60 * 60 * 1000,    // keep in memory 4 hours
    retry: false,                   // don't retry AI calls — serve fallback instead
  });

  // Stable reference — only recomputes when `data` actually changes (avoids
  // spurious seed-effect triggers in index.tsx that depend on this reference)
  const aiDishes = useMemo<DishData[] | undefined>(() => {
    if (data?.success) {
      return data.suggestions.map((s) => ({
        name: s.name,
        time: `${s.timeMinutes} min`,
        isVeg: s.diet === 'veg' || s.diet === 'vegan',
        isAIPick: true,
        description: s.description,
        timeMinutes: s.timeMinutes,
        moodTags: s.moodTags,
        kidsRating: s.kidsRating,
        allergyNote: s.allergyNote,
        cuisine: s.cuisine,
      }));
    }
    if (data && !data.success && 'fallbackSuggestions' in data) {
      return data.fallbackSuggestions.map((f) => ({
        name: f.name,
        time: `${f.timeMinutes} min`,
        isVeg: true,
        isAIPick: false,
      }));
    }
    return undefined;
  }, [data]);

  return {
    aiDishes,
    contextNote: data?.success ? data.contextNote : undefined,
    isLoading: enabled && (isLoading || isFetching),
    hasAIData: !!data,
    refresh,
  };
}
