'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { PracticeHistory } from '../../schemas/mastery.schema';
import {
  MasteryEmpty,
  MasteryError,
  MatrixSkeleton,
  PRIMARY_ACTION_CLASS,
  SECONDARY_ACTION_CLASS,
} from '../shared/MasteryStates';
import { PracticeHistoryRow } from './PracticeHistoryRow';

export interface HistoryQuery {
  data: PracticeHistory | undefined;
  error: unknown;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

interface PracticeHistoryListProps {
  query: HistoryQuery;
  isFiltered: boolean;
  mapHref: string;
  onClearFilter: () => void;
  onPageChange: (page: number) => void;
}

export function PracticeHistoryList({ query, isFiltered, mapHref, onClearFilter, onPageChange }: PracticeHistoryListProps) {
  const t = useTranslations('mastery');
  const { data } = query;

  if (!data) {
    return query.isError ? (
      <div className="rounded-3xl bg-surface">
        <MasteryError title={t('errors.loadTitle')} error={query.error} onRetry={() => void query.refetch()} />
      </div>
    ) : (
      <MatrixSkeleton label={t('states.loading')} />
    );
  }
  if (data.items.length === 0) {
    return (
      <div className="rounded-3xl bg-surface">
        <MasteryEmpty
          icon={isFiltered ? 'filter_alt_off' : 'history'}
          title={t(isFiltered ? 'history.filteredTitle' : 'history.emptyTitle')}
          description={t('history.emptyDescription')}
          action={
            isFiltered ? (
              <button type="button" className={PRIMARY_ACTION_CLASS} onClick={onClearFilter}>
                {t('history.clearFilter')}
              </button>
            ) : (
              <Link className={PRIMARY_ACTION_CLASS} href={mapHref}>
                {t('history.back')}
              </Link>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul
        aria-label={t('history.list')}
        aria-busy={query.isFetching}
        className={`space-y-3 transition-opacity motion-reduce:transition-none ${query.isFetching ? 'opacity-70' : ''}`}
      >
        {data.items.map((item) => (
          <PracticeHistoryRow key={item.sessionId} item={item} />
        ))}
      </ul>
      {data.totalPages > 1 && (
        <nav aria-label={t('history.pagination')} className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {t('history.pageOf', { page: data.pageNumber + 1, total: data.totalPages })}
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              className={`${SECONDARY_ACTION_CLASS} disabled:opacity-40`}
              disabled={data.pageNumber <= 0}
              onClick={() => onPageChange(data.pageNumber - 1)}
            >
              {t('history.previous')}
            </button>
            <button
              type="button"
              className={`${SECONDARY_ACTION_CLASS} disabled:opacity-40`}
              disabled={data.isLast}
              onClick={() => onPageChange(data.pageNumber + 1)}
            >
              {t('history.next')}
            </button>
          </span>
        </nav>
      )}
    </div>
  );
}
