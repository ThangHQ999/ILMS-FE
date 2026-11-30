'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MY_MASTERY_PATH } from '../../constants';
import { useMasteryDelta } from '../../hooks/useGraphHeatmap';
import { useStartPractice } from '../../hooks/useReview';
import { MasteryDeltaList } from '../shared/MasteryDeltaList';
import { PRIMARY_ACTION_CLASS, SECONDARY_ACTION_CLASS } from '../shared/MasteryStates';

interface AttemptMasteryChangeProps {
  classId: string;
  courseId?: string | null;
  attemptId: string;
}

/** "Knowledge progress" under an assessment result. Silent when the engine is off. */
export function AttemptMasteryChange({ classId, courseId, attemptId }: AttemptMasteryChangeProps) {
  const t = useTranslations('mastery');
  const delta = useMasteryDelta(classId, attemptId);
  const start = useStartPractice();
  const { data } = delta;

  if (data && !data.available && data.reason !== 'WAITING_FOR_RESULTS') return null;
  const hasWrong = Boolean(data?.items.some((item) => item.correct < item.total));
  const mapHref = `${MY_MASTERY_PATH}?classId=${classId}${courseId ? `&courseId=${courseId}` : ''}`;

  return (
    <section aria-labelledby="mastery-delta-title" className="space-y-3 rounded-3xl bg-surface p-6 text-foreground shadow-sm dark:shadow-none">
      <h2 id="mastery-delta-title" className="text-base font-semibold">
        {t('delta.title')}
      </h2>
      {delta.isPending ? (
        <span role="status" aria-label={t('states.loading')} className="block h-12 animate-pulse rounded-2xl bg-muted" />
      ) : !data ? (
        <p role="alert" className="text-sm">
          {t('errors.loadTitle')}{' '}
          <button type="button" className="font-semibold underline" onClick={() => void delta.refetch()}>
            {t('errors.retry')}
          </button>
        </p>
      ) : data.reason === 'WAITING_FOR_RESULTS' ? (
        <p role="status" className="text-sm text-muted-foreground">{t('delta.waiting')}</p>
      ) : data.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('delta.empty')}</p>
      ) : (
        <>
          <MasteryDeltaList items={data.items} />
          <div className="flex flex-wrap gap-2">
            {hasWrong && courseId && (
              <button
                type="button"
                className={`${PRIMARY_ACTION_CLASS} disabled:opacity-50`}
                disabled={start.isPending}
                onClick={() =>
                  start.mutate({ classId, courseId, mode: 'FIX_WRONG', sourceAttemptId: attemptId })
                }
              >
                {t('delta.retry')}
              </button>
            )}
            <Link className={SECONDARY_ACTION_CLASS} href={mapHref}>
              {t('delta.viewMap')}
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
