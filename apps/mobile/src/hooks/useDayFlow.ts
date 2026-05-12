import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useUserStore } from '../store/user-store';
import { usePlanStore } from '../store/plan-store';
import { apiPost } from '../services/api-client';
import type { DayFlow } from '@parentassist/types';

// ── API response types ────────────────────────────────────────────────────────

type DayFlowResponse =
  | {
      success: true;
      fromCache: boolean;
      promptVersion: string;
      dayFlow: DayFlow;
      generatedAt: string;
    }
  | {
      success: false;
      error: 'free_tier_limit';
      requestId: string;
      fallbackDayFlow: DayFlow;
    }
  | {
      success: false;
      error: 'ai_unavailable';
      requestId: string;
      fallbackDayFlow: DayFlow;
    };

// ── Helpers ───────────────────────────────────────────────────────────────────

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function msUntilMidnight(): number {
  const midnight = new Date();
  midnight.setDate(midnight.getDate() + 1);
  midnight.setHours(0, 0, 0, 0);
  return Math.max(60_000, midnight.getTime() - Date.now());
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface UseDayFlowResult {
  dayFlow: DayFlow | null;
  isLoading: boolean;
  refresh: () => void;
}

export function useDayFlow(): UseDayFlowResult {
  const session = useUserStore((s) => s.session);
  const { dayFlow: storedFlow, dayFlowDate, setDayFlow } = usePlanStore();
  const queryClient = useQueryClient();
  const today = todayDateString();

  // If plan store has today's flow (from AsyncStorage), use it as initial data
  const initialData: DayFlowResponse | undefined =
    storedFlow && dayFlowDate === today
      ? { success: true, fromCache: true, promptVersion: '', dayFlow: storedFlow, generatedAt: today }
      : undefined;

  const { data, isLoading, isFetching } = useQuery<DayFlowResponse>({
    queryKey: ['day-flow', today],
    queryFn: async (): Promise<DayFlowResponse> => {
      if (!session?.access_token) throw new Error('No session');

      const response = await apiPost<DayFlowResponse>(
        '/ai/day-flow',
        { date: today },
        session.access_token,
      );

      if (response.success) {
        setDayFlow(response.dayFlow, today);
      } else if ('fallbackDayFlow' in response) {
        setDayFlow(response.fallbackDayFlow, today);
      }

      return response;
    },
    initialData,
    enabled: !!session,
    staleTime: msUntilMidnight(),
    gcTime: msUntilMidnight() + 60_000,
    retry: false,
  });

  const refresh = useCallback(() => {
    if (!session?.access_token) return;
    queryClient.removeQueries({ queryKey: ['day-flow', today] });

    apiPost<DayFlowResponse>(
      '/ai/day-flow',
      { date: today, regenerate: true },
      session.access_token,
    )
      .then((response) => {
        if (response.success) {
          setDayFlow(response.dayFlow, today);
        } else if ('fallbackDayFlow' in response) {
          setDayFlow(response.fallbackDayFlow, today);
        }
        queryClient.setQueryData<DayFlowResponse>(['day-flow', today], response);
      })
      .catch(() => {
        // Silent — keep existing data on refresh error
      });
  }, [session, today, queryClient, setDayFlow]);

  let dayFlow: DayFlow | null = null;
  if (data?.success) {
    dayFlow = data.dayFlow;
  } else if (data && !data.success && 'fallbackDayFlow' in data) {
    dayFlow = data.fallbackDayFlow;
  }

  return {
    dayFlow,
    isLoading: !initialData && (isLoading || isFetching),
    refresh,
  };
}
