'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { PRACTICE_PATH } from '../../constants';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { PracticeHistoryItem } from '../../schemas/mastery.schema';
import { PRIMARY_ACTION_CLASS, SECONDARY_ACTION_CLASS } from '../shared/MasteryStates';

export function PracticeHistoryRow({ item }: { item: PracticeHistoryItem }) {
  const t = useTranslations('mastery.history');
  const format = useMasteryFormat();
  const date = format.dateTime(item.submittedAt ?? item.createdAt);
  const action =
    item.status === 'CREATED' ? 'resume' : item.status === 'SUBMITTED' ? 'review' : null;
  const result =
    item.correctCount != null
      ? t('correct', { correct: item.correctCount, total: item.questionCount })
      : t('questions', { count: item.questionCount });

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-surface p-5 shadow-sm dark:shadow-none">
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{t(`mode${item.mode}`)}</p>
        {item.conceptNames && item.conceptNames.length > 0 && (
          <p className="break-words text-sm">{item.conceptNames.join(', ')}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {[
            date,
            result,
            item.scorePercent != null ? t('score', { value: format.percent(item.scorePercent) }) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="whitespace-nowrap rounded-full bg-muted px-3 py-1 text-xs font-medium">
          {t(`status${item.status}`)}
        </span>
        {action && (
          <Link
            href={`${PRACTICE_PATH}/${item.sessionId}`}
            aria-label={t(`${action}Label`, { date })}
            className={action === 'resume' ? PRIMARY_ACTION_CLASS : SECONDARY_ACTION_CLASS}
          >
            {t(action)}
          </Link>
        )}
      </div>
    </li>
  );
}
