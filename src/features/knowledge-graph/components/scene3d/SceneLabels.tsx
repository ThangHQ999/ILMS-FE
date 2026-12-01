'use client';

import type { RefObject } from 'react';
import { STATE_ICON } from './state-icons';
import type { SceneNodeData } from './scene-types';

interface SceneLabelsProps {
  nodes: SceneNodeData[];
  activeId: string | null;
  elements: RefObject<Map<string, HTMLElement>>;
}

/** Names drawn over the canvas; `LabelProjector` positions them. */
export function SceneLabels({ nodes, activeId, elements }: SceneLabelsProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {nodes.map((node) => (
        <span
          key={node.id}
          ref={(element) => {
            if (!element) return;
            elements.current.set(node.id, element);
            return () => {
              elements.current.delete(node.id);
            };
          }}
          style={{ visibility: 'hidden' }}
          className={`absolute left-0 top-0 flex items-center overflow-hidden whitespace-nowrap rounded-full font-semibold shadow-sm ${
            node.progress?.path ? 'max-w-[320px] px-3 py-1.5 text-sm' : 'max-w-[240px] px-2.5 py-1 text-[11px]'
          } ${
            node.id === activeId ? 'bg-primary-container text-primary-on-container' : 'bg-surface/90 text-foreground'
          }`}
        >
          {node.progress && STATE_ICON[node.progress.state] && (
            <span className="material-symbols-outlined mr-1 shrink-0 text-[13px]">
              {STATE_ICON[node.progress.state]}
            </span>
          )}
          {node.progress?.path && <strong className="mr-1 shrink-0">{node.progress.path.step}.</strong>}
          {/* Only the name gives way: the step number and score always show. */}
          <span className="min-w-0 truncate">{node.label}</span>
          {node.progress?.path && (
            <strong className="ml-1 shrink-0">
              {node.progress.path.score == null ? '–' : Math.round(node.progress.path.score)}/{Math.round(node.progress.path.standard)}
            </strong>
          )}
        </span>
      ))}
    </div>
  );
}
