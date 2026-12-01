'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { masteryKeys } from '../constants';
import { addPrerequisite, removePrerequisite, type PrerequisiteInput } from '../services/prerequisite.service';
import { masteryErrorCode } from '../utils/error-code';

/** Prerequisite links a teacher adds by hand; the graph is read again after every change. */
export function usePrerequisiteLinks(courseId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations('mastery.errors');
  const options = {
    onSettled: () => queryClient.invalidateQueries({ queryKey: masteryKeys.graphs() }),
    onError: (error: unknown) => {
      toast.error(t(masteryErrorCode(error) ?? 'actionFailed'));
    },
  };

  const add = useMutation({
    mutationFn: (input: PrerequisiteInput) => addPrerequisite(courseId, input),
    ...options,
  });
  const remove = useMutation({
    mutationFn: (linkId: string) => removePrerequisite(courseId, linkId),
    ...options,
  });

  return { add, remove };
}
