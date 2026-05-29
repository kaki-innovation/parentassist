import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useUserStore } from '../store/user-store';
import { useFestivalStore } from '../store/festival-store';
import { apiPost } from '../services/api-client';
import type { FestivalPlanResponse } from '@parentassist/types';
import type { FestivalId } from '@parentassist/config';

export type FestivalPlanState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'success'; response: Extract<FestivalPlanResponse, { success: true }> }
  | { phase: 'teaser'; response: Extract<FestivalPlanResponse, { error: 'subscription_required' }> }
  | { phase: 'fallback'; response: Extract<FestivalPlanResponse, { error: 'ai_unavailable' }> }
  | { phase: 'error' };

export interface UseFestivalPlanResult {
  state: FestivalPlanState;
  generate: (festivalKey: FestivalId) => void;
  regenerate: (festivalKey: FestivalId) => void;
}

export function useFestivalPlan(): UseFestivalPlanResult {
  const session = useUserStore((s) => s.session);
  const { setFestivalPlan } = useFestivalStore();
  const queryClient = useQueryClient();

  const mutation = useMutation<FestivalPlanResponse, Error, { festivalKey: FestivalId; regenerate: boolean }>({
    mutationFn: async ({ festivalKey, regenerate }) => {
      if (!session?.access_token) throw new Error('No session');
      return apiPost<FestivalPlanResponse>(
        '/ai/festival-plan',
        { festivalKey, regenerate },
        session.access_token,
      );
    },
    onSuccess: (response) => {
      if (response.success) {
        setFestivalPlan(response.plan, response.savedPlanId);
        queryClient.setQueryData(['festival-plan', response.savedPlanId], response);
      } else if ('fallbackPlan' in response) {
        setFestivalPlan(response.fallbackPlan, '');
      }
    },
    onError: () => {
      Alert.alert('', "Couldn't generate plan — please try again", [{ text: 'OK' }]);
    },
  });

  const generate = useCallback(
    (festivalKey: FestivalId) => {
      mutation.mutate({ festivalKey, regenerate: false });
    },
    [mutation],
  );

  const regenerate = useCallback(
    (festivalKey: FestivalId) => {
      mutation.mutate({ festivalKey, regenerate: true });
    },
    [mutation],
  );

  let state: FestivalPlanState;

  if (mutation.isPending) {
    state = { phase: 'loading' };
  } else if (mutation.isSuccess && mutation.data) {
    const data = mutation.data;
    if (data.success) {
      state = { phase: 'success', response: data as Extract<FestivalPlanResponse, { success: true }> };
    } else if ('error' in data && data.error === 'subscription_required') {
      state = { phase: 'teaser', response: data as Extract<FestivalPlanResponse, { error: 'subscription_required' }> };
    } else if ('error' in data && data.error === 'ai_unavailable') {
      state = { phase: 'fallback', response: data as Extract<FestivalPlanResponse, { error: 'ai_unavailable' }> };
    } else {
      state = { phase: 'error' };
    }
  } else if (mutation.isError) {
    state = { phase: 'error' };
  } else {
    state = { phase: 'idle' };
  }

  return { state, generate, regenerate };
}
