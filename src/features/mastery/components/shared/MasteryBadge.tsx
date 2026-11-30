'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { MasteryStatus } from '../../schemas/mastery.schema';
import { MASTERY_LEVEL_META, NOT_STARTED_PATTERN } from '../../utils/mastery-level';

interface MasteryBadgeProps {
  status: MasteryStatus;
  percent?: number | null;
  /** Show the level name; otherwise it is only announced to screen readers. */
  showLabel?: boolean;
}

export function MasteryBadge({ status, percent, showLabel = false }: MasteryBadgeProps) {
  const t = useTranslations('mastery.levels');
  const format = useMasteryFormat();
  const meta = MASTERY_LEVEL_META[status];

  return (
    <span
      className={`relative inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${meta.className}`}
      style={status === 'NOT_STARTED' ? { backgroundImage: NOT_STARTED_PATTERN } : undefined}
    >
      <span aria-hidden="true" className="material-symbols-outlined !text-[14px]">
        {meta.icon}
      </span>
      {percent == null ? '—' : format.percent(percent)}
      <span className={showLabel ? '' : 'sr-only'}>{t(status)}</span>
    </span>
  );
}
