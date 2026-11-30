'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { masteryKeys, PRACTICE_PATH } from '../constants';
import {
  createPracticeSession,
  getRecommendations,
  type CreatePracticeInput,
} from '../services/practice.service';
import { masteryErrorCode } from '../utils/error-code';

export function useRecommendations(classId: string, courseId: string) {
  return useQuery({
    queryKey: masteryKeys.recommendations(classId, courseId),
    queryFn: () => getRecommendations(classId, courseId),
    enabled: Boolean(classId && courseId),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
}

/** Creates a session and opens it. Retrying a failed click reuses the same request id. */
export function useStartPractice() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations('mastery.errors');
  const requestIds = useRef(new Map<string, string>());

  return useMutation({
    mutationFn: (input: Omit<CreatePracticeInput, 'clientRequestId'>) => {
      const intent = JSON.stringify(input);
      const clientRequestId = requestIds.current.get(intent) ?? crypto.randomUUID();
      requestIds.current.set(intent, clientRequestId);
      return createPracticeSession({ ...input, clientRequestId });
    },
    onSuccess: (session, input) => {
      requestIds.current.delete(JSON.stringify(input));
      void queryClient.invalidateQueries({ queryKey: masteryKeys.recommendationsList() });
      void queryClient.invalidateQueries({ queryKey: masteryKeys.practiceSessions() });
      router.push(`${PRACTICE_PATH}/${session.sessionId}`);
    },
    onError: (error) => {
      toast.error(t(masteryErrorCode(error) ?? 'actionFailed'));
    },
  });
}
