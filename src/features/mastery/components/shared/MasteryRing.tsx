'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { MasteryStatus } from '../../schemas/mastery.schema';
import { MASTERY_LEVEL_META } from '../../utils/mastery-level';

interface MasteryRingProps {
  status: MasteryStatus;
  percent?: number | null;
  /** Drawn as a faded outer ring when the server sends it. */
  retention?: number | null;
}

function Arc({ radius, value, opacity }: { radius: number; value: number; opacity: number }) {
  const length = 2 * Math.PI * radius;
  return (
    <>
      <circle cx="48" cy="48" r={radius} fill="none" stroke="currentColor" strokeWidth="6" opacity="0.15" />
      <circle
        cx="48"
        cy="48"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${(Math.min(Math.max(value, 0), 100) / 100) * length} ${length}`}
        transform="rotate(-90 48 48)"
        opacity={opacity}
      />
    </>
  );
}

export function MasteryRing({ status, percent, retention }: MasteryRingProps) {
  const t = useTranslations('mastery.drawer');
  const format = useMasteryFormat();
  const mastery = percent == null ? '—' : format.percent(percent);
  const label =
    retention == null
      ? t('ringMastery', { mastery })
      : t('ringRetention', { mastery, retention: format.percent(retention) });

  return (
    <div
      role="img"
      aria-label={label}
      className={`relative grid h-24 w-24 shrink-0 place-items-center rounded-full ${MASTERY_LEVEL_META[status].className}`}
    >
      <svg viewBox="0 0 96 96" aria-hidden="true" className="absolute inset-0 h-full w-full">
        {retention != null && <Arc radius={43} value={retention} opacity={0.45} />}
        <Arc radius={34} value={percent ?? 0} opacity={1} />
      </svg>
      <span aria-hidden="true" className="text-base font-semibold tabular-nums">
        {mastery}
      </span>
    </div>
  );
}
