'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { followPath, getFollowedPath, getLearningPath, stopPath } from '../services/learning-path.service';
import { masteryErrorCode } from '../utils/error-code';

const followedKey = (classId: string, courseId: string) => ['mastery', 'followed-path', classId, courseId] as const;

/** The path the student follows; reading it also brings its reviews up to date on the server. */
export function useFollowedPath(classId: string, courseId: string, isEnabled = true) {
  return useQuery({
    queryKey: followedKey(classId, courseId),
    queryFn: () => getFollowedPath(classId, courseId),
    enabled: isEnabled && Boolean(classId && courseId),
    staleTime: 0,
    retry: false,
  });
}

export function useFollowPathActions(classId: string, courseId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations('mastery.errors');
  const onError = (error: unknown) => {
    toast.error(t(masteryErrorCode(error) ?? 'actionFailed'));
  };
  const follow = useMutation({
    mutationFn: (input: { target: string; standard?: number }) => followPath({ classId, courseId, ...input }),
    onSuccess: (data) => queryClient.setQueryData(followedKey(classId, courseId), data),
    onError,
  });
  const stop = useMutation({
    mutationFn: () => stopPath(classId, courseId),
    onSuccess: () => queryClient.setQueryData(followedKey(classId, courseId), { goal: null, path: null }),
    onError,
  });
  return { follow, stop };
}

/** The signed-in student's way to one concept; read again each time it is opened. */
export function useLearningPath(classId: string, courseId: string, target: string | null) {
  return useQuery({
    queryKey: ['mastery', 'learning-path', classId, courseId, target],
    queryFn: () => getLearningPath(classId, courseId, target ?? ''),
    enabled: Boolean(classId && courseId && target),
    staleTime: 0,
    retry: false,
  });
}
