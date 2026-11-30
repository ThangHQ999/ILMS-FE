'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { MasteryDeltaItem } from '../../schemas/mastery.schema';
import { MasteryBadge } from './MasteryBadge';

function direction(item: MasteryDeltaItem): 'new' | 'up' | 'down' | 'same' {
  if (item.before == null) return 'new';
  if (item.after == null || item.after === item.before) return 'same';
  return item.after > item.before ? 'up' : 'down';
}

const ICONS = { new: 'fiber_new', up: 'arrow_upward', down: 'arrow_downward', same: 'remove' } as const;

export function MasteryDeltaList({ items }: { items: MasteryDeltaItem[] }) {
  const t = useTranslations('mastery.delta');
  const format = useMasteryFormat();
  const percent = (value: number | null | undefined) => (value == null ? '—' : format.percent(value));

  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const way = direction(item);
        return (
          <li key={item.conceptId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-background p-3 text-sm">
            <span aria-hidden="true" className="material-symbols-outlined !text-[18px]">
              {ICONS[way]}
            </span>
            <span className="min-w-[10rem] flex-1">
              <span className="block font-medium">{item.conceptName}</span>
              <span className="block text-xs text-muted-foreground">
                {t('correct', { correct: item.correct, total: item.total })} · {t(way)}
              </span>
            </span>
            <span className="whitespace-nowrap tabular-nums">
              {t('change', { before: percent(item.before), after: percent(item.after) })}
            </span>
            {item.statusAfter && <MasteryBadge status={item.statusAfter} percent={item.after} />}
          </li>
        );
      })}
    </ul>
  );
}
