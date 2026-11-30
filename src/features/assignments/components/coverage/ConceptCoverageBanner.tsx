'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useConfirm } from '@/components/shared/ConfirmProvider';
import { getConceptCoverage, resyncConceptTags, type CoverageScope } from '../../services/coverage.service';
import { CoverageDetails } from './CoverageDetails';

interface ConceptCoverageBannerProps extends CoverageScope {
  /** Only a published delivery has captured tags to re-capture. */
  isPublished: boolean;
}

export function ConceptCoverageBanner({ classId, courseId, quizId, isPublished }: ConceptCoverageBannerProps) {
  const t = useTranslations('mastery.coverage');
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const isEnabled = Boolean(classId && courseId && quizId);
  const coverage = useQuery({
    queryKey: ['concept-coverage', classId, courseId, quizId],
    queryFn: () => getConceptCoverage({ classId, courseId, quizId }),
    enabled: isEnabled,
    retry: false,
  });
  const resync = useMutation({
    mutationFn: () => resyncConceptTags(classId, quizId),
    onSuccess: (result) => {
      toast.success(t('resyncDone', { updated: result.updatedQuestions, unmapped: result.stillUnmapped }));
      void queryClient.invalidateQueries({ queryKey: ['concept-coverage'] });
      void queryClient.invalidateQueries({ queryKey: ['mastery'] });
    },
    onError: () => toast.error(t('resyncError')),
  });

  if (!isEnabled) return null;

  async function handleResync(): Promise<void> {
    const isConfirmed = await confirm({
      title: t('resyncTitle'),
      message: t('resyncWarning'),
      confirmText: t('resync'),
      cancelText: t('cancel'),
    });
    if (isConfirmed) resync.mutate();
  }

  return (
    <section className="space-y-3 rounded-3xl bg-surface p-5 text-foreground shadow-sm dark:shadow-none">
      {coverage.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">{t('checking')}</p>
      ) : !coverage.data ? (
        <p role="alert" className="text-sm">
          {t('loadError')}{' '}
          <button type="button" className="font-semibold underline" onClick={() => void coverage.refetch()}>
            {t('retry')}
          </button>
        </p>
      ) : (
        <>
          <CoverageDetails coverage={coverage.data} />
          {isPublished && coverage.data.unmappedQuestions.length > 0 && (
            <p className="text-xs text-muted-foreground">{t('publishedHint')}</p>
          )}
          {isPublished && (
            <button
              type="button"
              disabled={resync.isPending}
              onClick={() => void handleResync()}
              className="whitespace-nowrap rounded-full bg-primary-container px-5 py-2 text-sm font-medium text-on-primary-container disabled:opacity-50"
            >
              {t('resync')}
            </button>
          )}
        </>
      )}
    </section>
  );
}
