'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import type { Layout3D } from '../../model/graph3d-model';
import type { KnowledgeCategory } from '../../types';
import type { CameraCommand } from './CameraRig';
import { Scene3DControls } from './Scene3DControls';
import { SceneConceptList } from './SceneConceptList';
import { SceneLabels } from './SceneLabels';
import { SceneLegend } from './SceneLegend';
import { useSceneData, type SceneInputEdge, type SceneInputNode, type SceneProgress } from './useSceneData';
import { useScenePalette } from './useScenePalette';

// three.js is only downloaded when the 3D view is actually shown.
const GraphScene3D = dynamic(() => import('./GraphScene3D'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface-hover" />,
});

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener('change', onChange);
      return () => query.removeEventListener('change', onChange);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

export interface Graph3DViewProps {
  nodes: SceneInputNode[];
  edges: SceneInputEdge[];
  progress?: SceneProgress;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  filterCategory: KnowledgeCategory;
  searchQuery: string;
  isSmartDimActive: boolean;
  highlightPathIds: string[] | null;
  highlightPairs?: ReadonlySet<string> | null;
  onSelectNode: (id: string | null) => void;
  onHoverNode: (id: string | null) => void;
  onClearPath: () => void;
  onUnavailable: () => void;
  /** Page controls float over the top and left edges there. */
  isFullscreen?: boolean;
}

export function Graph3DView({
  nodes, edges, progress, selectedNodeId, hoveredNodeId, filterCategory, searchQuery, isSmartDimActive,
  highlightPathIds, highlightPairs = null, onSelectNode, onHoverNode, onClearPath, onUnavailable, isFullscreen = false,
}: Graph3DViewProps) {
  const t = useTranslations('knowledgeGraph.view3d');
  const palette = useScenePalette();
  const isReducedMotion = useReducedMotion();
  const [layout, setLayout] = useState<Layout3D>('constellation');
  const [command, setCommand] = useState<CameraCommand | null>(null);
  const [isRotationOn, setIsRotationOn] = useState(true);
  const [isListOpen, setIsListOpen] = useState(false);

  const data = useSceneData({
    nodes,
    edges,
    progress,
    layout,
    selectedId: selectedNodeId,
    hoveredId: hoveredNodeId,
    category: filterCategory,
    searchQuery,
    isSmartDim: isSmartDimActive,
    pathIds: highlightPathIds,
    pathPairs: highlightPairs,
  });

  const labelElements = useRef(new Map<string, HTMLElement>());
  const activeId = hoveredNodeId ?? selectedNodeId;
  // Most important first: the active node, then the best connected.
  const labelledNodes = useMemo(
    () =>
      data.nodes
        .filter((node) => node.id === activeId || (data.labelIds.has(node.id) && (!data.litIds || data.litIds.has(node.id))))
        .sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId) || b.degree - a.degree),
    [data, activeId],
  );

  // "Learning tiers" has nothing to stack when no relation says what comes first.
  const isUnordered = layout === 'layers' && !data.edges.some((edge) => edge.group === 'prerequisite');

  const send = useCallback((type: CameraCommand['type']) => {
    setCommand((previous) => ({ type, nonce: (previous?.nonce ?? 0) + 1 }));
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === '0') send('reset');
    else if (event.key === '+' || event.key === '=') send('in');
    else if (event.key === '-') send('out');
    else if (event.key === 'Escape') onSelectNode(null);
  };

  return (
    <div
      className={`relative h-full w-full outline-none ${isFullscreen ? '[--scene-top:8.5rem]' : '[--scene-top:0.75rem]'}`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {palette && (
        <GraphScene3D
          data={data}
          palette={palette}
          selectedId={selectedNodeId}
          hoveredId={hoveredNodeId}
          command={command}
          isAutoRotating={isRotationOn && !isReducedMotion && !hoveredNodeId}
          isAnimated={!isReducedMotion}
          label={t('canvasLabel', { nodes: data.nodes.length, edges: data.edges.length })}
          labelledNodes={labelledNodes}
          labelElements={labelElements}
          onSelect={onSelectNode}
          onHover={onHoverNode}
          onInteract={() => setIsRotationOn(false)}
          onContextLost={onUnavailable}
        />
      )}

      <SceneLabels nodes={labelledNodes} activeId={activeId} elements={labelElements} />

      <SceneConceptList
        nodes={data.nodes}
        selectedId={selectedNodeId}
        isOpen={isListOpen}
        onToggle={() => setIsListOpen((open) => !open)}
        onSelect={onSelectNode}
      />

      {!isFullscreen && <SceneLegend palette={palette} data={data} />}

      <Scene3DControls
        layout={layout}
        onLayoutChange={(next) => {
          setLayout(next);
          send('reset');
        }}
        isRotationOn={isRotationOn && !isReducedMotion}
        canRotate={!isReducedMotion}
        onToggleRotation={() => setIsRotationOn((on) => !on)}
        onCommand={send}
        hasPath={!highlightPairs && Boolean(highlightPathIds?.length)}
        onClearPath={onClearPath}
        isFullscreen={isFullscreen}
      />

      <p className="sr-only" aria-live="polite">
        {selectedNodeId ? t('selected', { name: nodes.find((n) => n.id === selectedNodeId)?.label ?? '' }) : ''}
      </p>

      {(data.nodes.length < 6 || isUnordered) && (
        <p className="pointer-events-none absolute left-1/2 top-4 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-surface/90 px-4 py-2 text-xs text-muted-foreground shadow-sm md:block">
          {isUnordered ? t('noPrerequisites') : t('smallGraph')}
        </p>
      )}
    </div>
  );
}
