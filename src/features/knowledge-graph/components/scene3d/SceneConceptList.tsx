'use client';

import { useTranslations } from 'next-intl';
import { STATE_ICON } from './state-icons';
import type { SceneNodeData } from './scene-types';

interface SceneConceptListProps {
  nodes: SceneNodeData[];
  selectedId: string | null;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (id: string) => void;
}

/** The keyboard and screen reader route to every node: a canvas cannot be tabbed through. */
export function SceneConceptList({ nodes, selectedId, isOpen, onToggle, onSelect }: SceneConceptListProps) {
  const t = useTranslations('knowledgeGraph.view3d');
  const tState = useTranslations('knowledgeGraph.mastery');
  return (
    <div className="absolute left-3 top-[var(--scene-top)] z-20 flex max-h-[40%] w-60 flex-col items-start gap-2">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-surface/95 px-3.5 py-2 text-xs font-semibold text-foreground shadow-md hover:bg-surface-hover"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">list</span>
        {t('conceptList', { count: nodes.length })}
      </button>
      {isOpen && (
        <ul className="w-full overflow-y-auto rounded-3xl bg-surface/95 p-2 shadow-md">
          {nodes.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                aria-current={node.id === selectedId}
                onClick={() => onSelect(node.id)}
                className={`flex w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-left text-xs ${
                  node.id === selectedId ? 'bg-primary-container text-primary-on-container' : 'text-foreground hover:bg-surface-hover'
                }`}
              >
                {node.progress && STATE_ICON[node.progress.state] && (
                  <>
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      {STATE_ICON[node.progress.state]}
                    </span>
                    <span className="sr-only">{tState(`state.${node.progress.state}`)}</span>
                  </>
                )}
                <span className="truncate">{node.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
