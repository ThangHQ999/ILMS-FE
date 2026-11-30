'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { confirmConceptMapping } from '../../services/coverage.service';

interface ConfirmConceptButtonProps {
  questionId: string;
  conceptId: string;
  name: string;
}

export function ConfirmConceptButton({ questionId, conceptId, name }: ConfirmConceptButtonProps) {
  const t = useTranslations('mastery.coverage');
  const queryClient = useQueryClient();
  const confirm = useMutation({
    mutationFn: () => confirmConceptMapping(questionId, conceptId),
    onSuccess: () => {
      toast.success(t('confirmed'));
      void queryClient.invalidateQueries({ queryKey: ['concept-coverage'] });
      void queryClient.invalidateQueries({ queryKey: ['concept-mapping-rows', questionId] });
    },
    onError: () => toast.error(t('confirmError')),
  });

  return (
    <button
      type="button"
      disabled={confirm.isPending}
      aria-label={t('confirmLabel', { name })}
      onClick={() => confirm.mutate()}
      className="whitespace-nowrap rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {t('confirm')}
    </button>
  );
}
