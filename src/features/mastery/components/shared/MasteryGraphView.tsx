'use client';

import { useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import type { GraphHeatmap } from '../../schemas/mastery.schema';
import { masteryErrorCode } from '../../utils/error-code';
import { filterWeakGraph } from '../../utils/graph-layout';
import type { PreviewState } from '../../utils/matrix-state';
import { MasteryGraphList } from './MasteryGraphList';
import {
  MasteryEmpty,
  MasteryError,
  MatrixSkeleton,
  SECONDARY_ACTION_CLASS,
} from './MasteryStates';

const MasteryGraphCanvas = dynamic(
  () => import('./MasteryGraphCanvas').then((module) => module.MasteryGraphCanvas),
  { ssr: false }
);

const NARROW = '(max-width: 639px)';
function subscribeNarrow(onChange: () => void): () => void {
  const media = window.matchMedia(NARROW);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export interface GraphQuery {
  data: GraphHeatmap | undefined;
  error: unknown;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

interface MasteryGraphViewProps {
  query: GraphQuery;
  preview?: PreviewState;
  emptyAction?: React.ReactNode;
  onSelect: (conceptId: string) => void;
}

export function MasteryGraphView({ query, preview = 'live', emptyAction, onSelect }: MasteryGraphViewProps) {
  const t = useTranslations('mastery');
  const isNarrow = useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false
  );
  const [isList, setIsList] = useState(false);
  // Until the user chooses, small screens start with the weak concepts only.
  const [weakChoice, setWeakChoice] = useState<boolean | null>(null);
  const isWeakOnly = weakChoice ?? isNarrow;
  const { data } = query;

  if (preview === 'loading') return <MatrixSkeleton label={t('states.loading')} />;
  const code = masteryErrorCode(query.error);
  // A course without an approved graph is a zero-data state, not a failure to retry.
  const isMissing =
    preview === 'empty' ||
    (!data && code === 'KNOWLEDGE_GRAPH_NOT_FOUND') ||
    data?.nodes.length === 0;
  if (!isMissing && (preview === 'error' || (!data && query.isError))) {
    return (
      <div className="rounded-3xl bg-surface">
        <MasteryError
          title={code ? t(`errors.${code}`) : t('errors.loadTitle')}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  }
  if (isMissing) {
    return (
      <div className="rounded-3xl bg-surface">
        <MasteryEmpty
          icon="hub"
          title={t('graph.emptyTitle')}
          description={t('graph.emptyDescription')}
          action={emptyAction}
        />
      </div>
    );
  }
  if (!data) return <MatrixSkeleton label={t('states.loading')} />;

  const shown = isWeakOnly ? filterWeakGraph(data.nodes, data.edges) : data;
  const isRefreshing = query.isFetching || preview === 'fetching';
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={isList} className={SECONDARY_ACTION_CLASS} onClick={() => setIsList(!isList)}>
          {t(isList ? 'graph.graphView' : 'graph.listView')}
        </button>
        <button type="button" aria-pressed={isWeakOnly} className={SECONDARY_ACTION_CLASS} onClick={() => setWeakChoice(!isWeakOnly)}>
          {t(isWeakOnly ? 'graph.showAll' : 'graph.showWeak')}
        </button>
      </div>
      <div
        aria-busy={isRefreshing}
        className={`transition-opacity motion-reduce:transition-none ${isRefreshing ? 'opacity-70' : ''}`}
      >
        {shown.nodes.length === 0 ? (
          <p className="rounded-3xl bg-surface p-6 text-sm text-muted-foreground">{t('graph.noWeak')}</p>
        ) : isList ? (
          <MasteryGraphList graph={data} nodes={shown.nodes} onSelect={onSelect} />
        ) : (
          <MasteryGraphCanvas
            // Remount so the view is refitted when the node set changes.
            key={`${isWeakOnly}:${shown.nodes.length}`}
            nodes={shown.nodes}
            edges={shown.edges}
            rootCauseHints={data.rootCauseHints}
            onSelect={onSelect}
          />
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t('graph.edgeLegend')}</p>
    </div>
  );
}
