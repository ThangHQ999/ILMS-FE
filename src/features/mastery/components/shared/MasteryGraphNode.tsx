'use client';

import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { GraphNodeData } from '../../utils/graph-layout';
import { MASTERY_LEVEL_META, NOT_STARTED_PATTERN } from '../../utils/mastery-level';

export type MasteryFlowNode = Node<{ concept: GraphNodeData; onSelect: (id: string) => void }, 'mastery'>;

export function MasteryGraphNode({ data }: NodeProps<MasteryFlowNode>) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const { concept, onSelect } = data;
  const { masteryPercent, masteryStatus, isForgetting } = concept.mastery;
  const value = masteryPercent == null ? '—' : format.percent(masteryPercent);

  return (
    <button
      type="button"
      onClick={() => onSelect(concept.conceptId)}
      aria-label={t('graph.nodeLabel', {
        concept: concept.label,
        value: masteryPercent == null ? t('teacher.noValue') : value,
        level: t(`levels.${masteryStatus}`),
      })}
      className={`w-52 rounded-2xl px-3 py-2 text-left shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring ${MASTERY_LEVEL_META[masteryStatus].className} ${isForgetting ? 'outline-dashed outline-2 outline-offset-2 outline-amber-500' : ''}`}
      style={masteryStatus === 'NOT_STARTED' ? { backgroundImage: NOT_STARTED_PATTERN } : undefined}
    >
      <Handle type="target" position={Position.Left} className="!opacity-0" />
      <span className="block truncate text-sm font-semibold">{concept.label}</span>
      <span className="flex items-center gap-1 text-xs tabular-nums">
        <span aria-hidden="true" className="material-symbols-outlined !text-[14px]">
          {MASTERY_LEVEL_META[masteryStatus].icon}
        </span>
        {value}
      </span>
      <Handle type="source" position={Position.Right} className="!opacity-0" />
    </button>
  );
}
