'use client';

import { useTranslations } from 'next-intl';
import type { GraphHeatmap } from '../../schemas/mastery.schema';
import { weakPrerequisiteLabels, type GraphNodeData } from '../../utils/graph-layout';
import { compareByMastery } from '../../utils/mastery-level';
import { MasteryBadge } from './MasteryBadge';

interface MasteryGraphListProps {
  graph: GraphHeatmap;
  nodes: GraphNodeData[];
  onSelect: (conceptId: string) => void;
}

/** Same facts as the canvas, for keyboards, screen readers and small screens. */
export function MasteryGraphList({ graph, nodes, onSelect }: MasteryGraphListProps) {
  const t = useTranslations('mastery.graph');
  const sorted = [...nodes].sort((a, b) => compareByMastery(a.mastery, b.mastery));

  return (
    <ul className="space-y-1 rounded-3xl bg-surface p-3 shadow-sm dark:shadow-none">
      {sorted.map((node) => {
        const causes = weakPrerequisiteLabels(graph, node.conceptId);
        return (
          <li key={node.id}>
            <button
              type="button"
              onClick={() => onSelect(node.conceptId)}
              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-sm hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="min-w-0">
                <span className="block font-medium">{node.label}</span>
                {causes.length > 0 && (
                  <span className="block text-xs text-destructive-foreground">
                    {t('rootCause', { names: causes.join(', ') })}
                  </span>
                )}
              </span>
              <MasteryBadge status={node.mastery.masteryStatus} percent={node.mastery.masteryPercent} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
