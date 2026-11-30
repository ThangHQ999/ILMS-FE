'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { ConceptCell } from '../../schemas/mastery.schema';

export interface TooltipTarget {
  studentName: string;
  conceptName: string;
  value: ConceptCell | undefined;
  top: number;
  left: number;
}

/** One tooltip shared by every cell. Visual only: cells carry the same facts in `aria-label`. */
export function MatrixTooltip({ target }: { target: TooltipTarget }) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const { value } = target;
  const status = value?.masteryStatus ?? 'NOT_STARTED';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-40 w-56 -translate-x-1/2 -translate-y-full space-y-1 rounded-2xl bg-foreground p-3 text-xs text-background shadow-lg"
      style={{ top: target.top - 8, left: target.left }}
    >
      <p className="font-semibold">{target.studentName}</p>
      <p>{target.conceptName}</p>
      <p>
        {value?.masteryPercent == null ? '—' : format.percent(value.masteryPercent)} ·{' '}
        {t(`levels.${status}`)}
      </p>
      <p>{t('teacher.graded', { count: value?.evidenceCount ?? 0 })}</p>
      {value?.isForgetting && <p>{t('teacher.forgetting')}</p>}
      {value?.inGraph === false && <p>{t('teacher.notInGraph')}</p>}
    </div>
  );
}
