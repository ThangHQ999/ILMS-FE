'use client';

import { useTranslations } from 'next-intl';
import type { ClassHeatmap } from '../../schemas/mastery.schema';
import { SECONDARY_ACTION_CLASS } from '../shared/MasteryStates';

interface MasteryPaginationProps {
  students: ClassHeatmap['students'];
  onPageChange: (page: number) => void;
}

export function MasteryPagination({ students, onPageChange }: MasteryPaginationProps) {
  const t = useTranslations('mastery.teacher');
  const { pageNumber, totalPages, totalElements, isLast } = students;

  return (
    <nav aria-label={t('pagination')} className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">
        {t('pageOf', { page: pageNumber + 1, total: Math.max(totalPages, 1), count: totalElements })}
      </span>
      {totalPages > 1 && (
        <span className="flex gap-2">
          <button
            type="button"
            className={`${SECONDARY_ACTION_CLASS} disabled:opacity-40`}
            disabled={pageNumber <= 0}
            onClick={() => onPageChange(pageNumber - 1)}
          >
            {t('previous')}
          </button>
          <button
            type="button"
            className={`${SECONDARY_ACTION_CLASS} disabled:opacity-40`}
            disabled={isLast}
            onClick={() => onPageChange(pageNumber + 1)}
          >
            {t('next')}
          </button>
        </span>
      )}
    </nav>
  );
}
