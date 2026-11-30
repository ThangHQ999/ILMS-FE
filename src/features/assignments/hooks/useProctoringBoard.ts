'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProctoringAttempts, getProctoringClasses } from '../services/proctoring.service';
import { getQuizzes } from '../services/quiz.service';

const REFRESH_MS = 10_000;

export function useProctoringBoard() {
  const [classId, setClassId] = useState<string | null>(null);
  const [quizId, setQuizId] = useState<string | null>(null);

  const classes = useQuery({
    queryKey: ['proctoring', 'classes'],
    queryFn: getProctoringClasses,
    staleTime: 60_000,
  });
  const currentClass = classes.data?.find((item) => item.id === classId) ?? classes.data?.[0] ?? null;

  const quizzes = useQuery({
    queryKey: ['proctoring', 'quizzes', currentClass?.id],
    queryFn: async () =>
      (await getQuizzes({ classId: currentClass!.id, size: 100 })).filter((quiz) => quiz.status !== 'draft'),
    enabled: Boolean(currentClass),
  });
  // A quiz that is running now is the one most likely to be watched.
  const currentQuiz =
    quizzes.data?.find((quiz) => quiz.id === quizId) ??
    quizzes.data?.find((quiz) => quiz.status === 'live') ??
    quizzes.data?.[0] ??
    null;

  const attempts = useQuery({
    queryKey: ['proctoring', 'attempts', currentQuiz?.id],
    queryFn: () => getProctoringAttempts(currentQuiz!.id),
    enabled: Boolean(currentQuiz),
    refetchInterval: REFRESH_MS,
  });

  const failed = [classes, quizzes, attempts].filter((query) => query.isError);

  return {
    classes: classes.data ?? [],
    quizzes: quizzes.data ?? [],
    classId: currentClass?.id ?? '',
    quizId: currentQuiz?.id ?? '',
    selectClass: (id: string) => {
      setClassId(id);
      setQuizId(null);
    },
    selectQuiz: setQuizId,
    attempts: attempts.data ?? null,
    updatedAt: attempts.dataUpdatedAt,
    isLoading: classes.isLoading || quizzes.isLoading || attempts.isLoading,
    isRefreshing: attempts.isFetching,
    isError: failed.length > 0,
    refresh: () => {
      if (failed.length > 0) failed.forEach((query) => void query.refetch());
      else void attempts.refetch();
    },
  };
}
