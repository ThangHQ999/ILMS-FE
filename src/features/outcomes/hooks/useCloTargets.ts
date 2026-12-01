'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/components/ui/sonner';
import { updateClo } from '../services/outcome.service';
import { outcomeKeys } from './useOutcomes';

/** Gives every listed outcome the same target, through the existing update endpoint. */
export function useSetAllCloTargets(courseId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations('clo');

  return useMutation({
    mutationFn: async ({ ids, targetScore }: { ids: string[]; targetScore: number }) => {
      // One at a time: a failure then leaves a clear point where it stopped.
      for (const id of ids) await updateClo(courseId, id, { targetScore });
    },
    onSuccess: () => toast.success(t('allSaved')),
    onError: () => toast.error(t('allFailed')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: outcomeKeys.clos(courseId) }),
  });
}
