'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { masteryKeys } from '../constants';
import type { PracticeSession } from '../schemas/mastery.schema';
import {
  abandonPracticeSession,
  getPracticeSession,
  submitPracticeSession,
  type PracticeAnswerInput,
} from '../services/practice.service';
import { masteryErrorCode } from '../utils/error-code';

export function usePracticeSession(sessionId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations('mastery.errors');
  const key = masteryKeys.practiceSession(sessionId);
  const session = useQuery({
    queryKey: key,
    queryFn: () => getPracticeSession(sessionId),
    // Refetching mid-session could reorder what the student is answering.
    refetchOnWindowFocus: false,
    retry: false,
  });
  const onError = (error: unknown) => {
    toast.error(t(masteryErrorCode(error) ?? 'actionFailed'));
    // A closed or expired session has a new state to show.
    void queryClient.invalidateQueries({ queryKey: key });
  };

  const submit = useMutation({
    mutationFn: (answers: PracticeAnswerInput[]) => submitPracticeSession(sessionId, answers),
    onSuccess: (result) => {
      queryClient.setQueryData<PracticeSession>(
        key,
        (current) => current && { ...current, status: 'SUBMITTED', result }
      );
      // Practice answers move mastery, retention and the suggestions.
      for (const queryKey of [
        masteryKeys.students(),
        masteryKeys.classHeatmaps(),
        masteryKeys.gapsList(),
        masteryKeys.graphs(),
        masteryKeys.recommendationsList(),
        [...masteryKeys.practiceSessions(), 'history'],
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
    onError,
  });
  const abandon = useMutation({
    mutationFn: () => abandonPracticeSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masteryKeys.recommendationsList() });
      queryClient.removeQueries({ queryKey: key });
      void queryClient.invalidateQueries({ queryKey: masteryKeys.practiceSessions() });
    },
    onError,
  });

  return { session, submit, abandon };
}
