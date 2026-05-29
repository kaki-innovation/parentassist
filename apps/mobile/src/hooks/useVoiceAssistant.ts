import { useMutation } from '@tanstack/react-query';
import { useUserStore } from '../store/user-store';
import { apiPost } from '../services/api-client';

export interface VoiceRequest {
  speech: string;
  recipeId?: string;
  currentStep?: number;
  kidsPresent?: boolean;
}

export interface VoiceResponse {
  success: boolean;
  spoken: string;
  stepComplete: boolean;
  nextStepPreview: string;
  timerSeconds: number | null;
  safetyFlag: string | null;
}

export function useVoiceAssistant() {
  const session = useUserStore((s) => s.session);

  return useMutation({
    mutationFn: async (request: VoiceRequest): Promise<VoiceResponse> => {
      if (!session?.access_token) throw new Error('No session');
      return apiPost<VoiceResponse>('/ai/voice', request, session.access_token);
    },
  });
}
