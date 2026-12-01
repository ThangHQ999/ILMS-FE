'use client';

import { useTranslations } from 'next-intl';
import { graphLayout, NODE_H, NODE_W } from './graph-layout';
import type { ReviewDraft } from './review-state';

const STROKE = { pending: 'stroke-blue-500', approved: 'stroke-emerald-500', flagged: 'stroke-amber-500' };

/** The draft as it would look once published. Choosing a concept returns to the list to change it. */
export function ReviewGraph({ draft, selectedId, onOpen }: { draft: ReviewDraft; selectedId?: string; onOpen: (id: string) => void }) {
  const t = useTranslations('materialsHub.reviewPreview');
  const { positions, width, height } = graphLayout(draft);

  return (
    <div className="p-4 sm:px-6">
      <p className="mb-3 text-xs text-muted-foreground">{t('graphHint')}</p>
      <div className="overflow-auto rounded-3xl bg-surface p-4 shadow-sm">
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="mx-auto" role="group" aria-label={t('tab.graph')}>
          <defs>
            <marker id="review-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="fill-slate-400" />
            </marker>
          </defs>
          {draft.relations.map((relation) => {
            const a = positions.get(relation.from);
            const b = positions.get(relation.to);
            if (!a || !b) return null;
            // From the side that faces the other node, so that the arrow stays visible.
            const sameColumn = a.x === b.x;
            const startX = sameColumn ? a.x + NODE_W : a.x < b.x ? a.x + NODE_W : a.x;
            const endX = sameColumn ? b.x + NODE_W : a.x < b.x ? b.x : b.x + NODE_W;
            const startY = a.y + NODE_H / 2;
            const endY = b.y + NODE_H / 2;
            const bend = sameColumn ? 90 : (endX - startX) / 2;
            const path = `M${startX} ${startY} C${startX + bend} ${startY}, ${endX + (sameColumn ? bend : -bend)} ${endY}, ${endX} ${endY}`;
            const labelX = sameColumn ? startX + 68 : (startX + endX) / 2;
            return (
              <g key={relation.id}>
                <path d={path} fill="none" className="stroke-slate-400" strokeWidth="1.5" markerEnd="url(#review-arrow)" />
                {/* A loop within a column drops its words below the midline, clear of the arrows crossing it. */}
                <text x={labelX} y={(startY + endY) / 2 + (sameColumn ? 22 : -4)} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                  {t(`relation.${relation.type}`)}
                </text>
              </g>
            );
          })}
          {draft.concepts.map((concept) => {
            const at = positions.get(concept.id)!;
            return (
              <g key={concept.id} role="button" tabIndex={0} aria-label={concept.name} className="cursor-pointer"
                onClick={() => onOpen(concept.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onOpen(concept.id);
                  }
                }}>
                <rect x={at.x} y={at.y} width={NODE_W} height={NODE_H} rx="16" className={`fill-background ${STROKE[concept.status]}`}
                  strokeWidth={concept.id === selectedId ? 3 : 1.5} />
                <text x={at.x + NODE_W / 2} y={at.y + NODE_H / 2 + 4} textAnchor="middle" className="fill-foreground text-[13px] font-bold">
                  {concept.name.length > 26 ? `${concept.name.slice(0, 25)}…` : concept.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
