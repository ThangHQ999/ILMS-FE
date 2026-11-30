'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ClassHeatmap, HeatmapStudent } from '../../schemas/mastery.schema';
import { filterConceptsByLevel, type LevelFilter } from '../../utils/mastery-matrix';
import { hasNoEvidence, resolveMatrixState, type PreviewState } from '../../utils/matrix-state';
import { MasteryMatrixTable } from './MasteryMatrixTable';
import { MasteryPagination } from './MasteryPagination';
import {
  MasteryEmpty,
  MasteryError,
  MatrixSkeleton,
  PRIMARY_ACTION_CLASS,
  SECONDARY_ACTION_CLASS,
} from '../shared/MasteryStates';

export interface MatrixQuery {
  data: ClassHeatmap | undefined;
  error: unknown;
  isError: boolean;
  isFetching: boolean;
  isPlaceholderData?: boolean;
  refetch: () => unknown;
}

interface MasteryMatrixViewProps {
  classId: string;
  query: MatrixQuery;
  preview: PreviewState;
  search: string;
  level: LevelFilter;
  page: number;
  onPageChange: (page: number) => void;
  onClearSearch: () => void;
  onClearLevel: () => void;
  onSelect: (student: HeatmapStudent, conceptId: string | null) => void;
}

export function MasteryMatrixView({
  classId,
  query,
  preview,
  search,
  level,
  page,
  onPageChange,
  onClearSearch,
  onClearLevel,
  onSelect,
}: MasteryMatrixViewProps) {
  const t = useTranslations('mastery');
  const { data } = query;
  const state = resolveMatrixState({
    preview,
    isError: query.isError,
    data,
    isPlaceholder: query.isPlaceholderData,
    search,
    level,
  });
  const isBeyondLastPage = Boolean(
    data && !query.isFetching && page > 0 && data.students.items.length === 0
  );

  // A shared URL can point past the last page; there is no row to click back from.
  useEffect(() => {
    if (isBeyondLastPage) onPageChange(0);
  }, [isBeyondLastPage, onPageChange]);

  if (state === 'loading') return <MatrixSkeleton label={t('states.loading')} />;
  if (state === 'error') {
    return (
      <MasteryError title={t('errors.loadTitle')} error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (state === 'noConcepts') {
    return (
      <MasteryEmpty
        icon="sell"
        title={t('states.noConceptsTitle')}
        description={t('states.noConceptsDescription')}
        action={
          <>
            <Link className={PRIMARY_ACTION_CLASS} href={`/classes/${classId}?tab=assignments`}>
              {t('states.createQuiz')}
            </Link>
            <Link className={SECONDARY_ACTION_CLASS} href="/assignments/question-bank">
              {t('states.tagConcepts')}
            </Link>
          </>
        }
      />
    );
  }
  if (state === 'noStudents') {
    return (
      <MasteryEmpty
        icon="group_add"
        title={t('states.noStudentsTitle')}
        description={t('states.noStudentsDescription')}
        action={
          <Link className={PRIMARY_ACTION_CLASS} href={`/classes/${classId}?tab=people`}>
            {t('states.manageMembers')}
          </Link>
        }
      />
    );
  }
  if (state === 'noSearchMatch' || state === 'noLevelMatch') {
    const isSearch = state === 'noSearchMatch';
    return (
      <MasteryEmpty
        icon={isSearch ? 'search_off' : 'filter_alt_off'}
        title={t(isSearch ? 'states.noSearchTitle' : 'states.noLevelTitle')}
        description={t(isSearch ? 'states.noSearchDescription' : 'states.noLevelDescription')}
        action={
          <button type="button" className={PRIMARY_ACTION_CLASS} onClick={isSearch ? onClearSearch : onClearLevel}>
            {t(isSearch ? 'states.clearSearch' : 'states.clearLevel')}
          </button>
        }
      />
    );
  }
  if (!data) return <MatrixSkeleton label={t('states.loading')} />;

  const isRefreshing = query.isFetching || preview === 'fetching';
  return (
    <div className="space-y-3">
      {query.isError && (
        <MasteryError title={t('errors.loadTitle')} error={query.error} onRetry={() => void query.refetch()} />
      )}
      {hasNoEvidence(data) && (
        <p role="status" className="rounded-2xl bg-info px-4 py-2 text-xs text-info-foreground">
          {t('states.noEvidenceBanner')}
        </p>
      )}
      <p role="status" className="sr-only">
        {isRefreshing ? t('teacher.refreshing') : ''}
      </p>
      <div
        aria-busy={isRefreshing}
        className={`space-y-3 transition-opacity motion-reduce:transition-none ${isRefreshing ? 'opacity-70' : ''}`}
      >
        <MasteryMatrixTable
          data={data}
          concepts={filterConceptsByLevel(data.concepts, data.classAverages, level)}
          onSelect={onSelect}
        />
        <MasteryPagination students={data.students} onPageChange={onPageChange} />
      </div>
    </div>
  );
}
