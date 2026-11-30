'use client';

import { useTranslations } from 'next-intl';
import type { AtRiskStudent, ClassGaps } from '../../schemas/mastery.schema';
import type { PreviewState } from '../../utils/matrix-state';
import { AtRiskStudentList } from './AtRiskStudentList';
import { CardsSkeleton, MasteryError } from '../shared/MasteryStates';
import { WeakConceptList } from './WeakConceptList';

export interface GapsQuery {
  data: ClassGaps | undefined;
  error: unknown;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

interface KnowledgeGapsPanelProps {
  query: GapsQuery;
  preview: PreviewState;
  onSelect: (student: AtRiskStudent) => void;
}

export function KnowledgeGapsPanel({ query, preview, onSelect }: KnowledgeGapsPanelProps) {
  const t = useTranslations('mastery');
  const data = preview === 'empty' && query.data
    ? { ...query.data, gaps: [], atRiskStudents: [] }
    : query.data;
  const isFailed = preview === 'error' || (!data && query.isError);

  if (preview === 'loading') return <CardsSkeleton label={t('states.loading')} />;
  if (isFailed) {
    return (
      <div className="rounded-3xl bg-surface">
        <MasteryError title={t('errors.gapsTitle')} error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  if (!data) return <CardsSkeleton label={t('states.loading')} />;

  const isRefreshing = query.isFetching || preview === 'fetching';
  return (
    <div className="space-y-3">
      {query.isError && (
        <MasteryError title={t('errors.gapsTitle')} error={query.error} onRetry={() => void query.refetch()} />
      )}
      <div
        aria-busy={isRefreshing}
        className={`grid items-start gap-6 transition-opacity motion-reduce:transition-none lg:grid-cols-2 ${isRefreshing ? 'opacity-70' : ''}`}
      >
        <WeakConceptList gaps={data.gaps} threshold={data.threshold} />
        <AtRiskStudentList students={data.atRiskStudents} onSelect={onSelect} />
      </div>
    </div>
  );
}
