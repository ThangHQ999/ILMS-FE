'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { ClassGaps } from '../../schemas/mastery.schema';
import { gapPercentBelow } from '../../utils/mastery-matrix';

export function WeakConceptList({ gaps, threshold }: { gaps: ClassGaps['gaps']; threshold: number }) {
  const t = useTranslations('mastery.gaps');
  const format = useMasteryFormat();

  return (
    <section aria-labelledby="mastery-weak-title" className="space-y-4 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
      <header>
        <h3 id="mastery-weak-title" className="text-base font-semibold">
          {t('weakTitle')}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t('weakDescription', { threshold: format.percent(threshold) })}
        </p>
      </header>
      {gaps.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('noGaps')}</p>
      ) : (
        <ul className="space-y-4">
          {gaps.map((gap) => {
            const share = gapPercentBelow(gap);
            return (
              <li key={gap.conceptId} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{gap.conceptName}</span>
                  {gap.averageMastery != null && (
                    <span className="whitespace-nowrap text-xs text-muted-foreground">
                      {t('average', { value: format.percent(gap.averageMastery) })}
                    </span>
                  )}
                </div>
                <div
                  role="img"
                  aria-label={t('barLabel', { concept: gap.conceptName, percent: format.percent(share) })}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-destructive-foreground"
                    style={{ width: `${Math.min(Math.max(share, 0), 100)}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{t('belowCount', { below: gap.studentsBelow, assessed: gap.assessedStudents })}</span>
                  {gap.noQuestionAvailable && (
                    <span className="whitespace-nowrap rounded-full bg-warning-container px-2.5 py-0.5 text-on-warning-container">
                      {t('noQuestion')}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
