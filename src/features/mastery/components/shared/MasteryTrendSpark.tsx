'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { TrendPoint } from '../../schemas/mastery.schema';
import { parseCalendarDate, sparklinePoints } from '../../utils/mastery-matrix';

const WIDTH = 240;
const HEIGHT = 48;

export function MasteryTrendSpark({ points }: { points: TrendPoint[] }) {
  const t = useTranslations('mastery.drawer');
  const format = useMasteryFormat();
  const first = points[0];
  const last = points[points.length - 1];
  const describe = (point: TrendPoint) =>
    `${format.percent(point.mastery)} (${format.day(parseCalendarDate(point.date))})`;

  return (
    <figure className="space-y-1 text-primary-foreground dark:text-primary">
      <svg
        role="img"
        aria-label={t('trendChart', { from: describe(first), to: describe(last) })}
        viewBox={`-4 -4 ${WIDTH + 8} ${HEIGHT + 8}`}
        className="h-14 w-full"
        preserveAspectRatio="none"
      >
        <polyline
          points={sparklinePoints(points.map((point) => point.mastery), WIDTH, HEIGHT)}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <figcaption className="flex justify-between text-[11px] text-muted-foreground">
        <span>{describe(first)}</span>
        {points.length > 1 && <span>{describe(last)}</span>}
      </figcaption>
    </figure>
  );
}
