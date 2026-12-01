'use client';

import { useCallback, useMemo, useState } from 'react';
import type { Edge, Node } from '@xyflow/react';
import { placePath } from '../model/learning-path';
import { applyMastery, mergeEdges, type MasteryOverlay } from '../model/mastery-overlay';
import type { KnowledgeEdgeData, KnowledgeNodeData } from '../types';

const STORAGE_KEY = 'ilms_graph_mastery';

/** On unless the user switched it off before. */
export function useMasteryToggle() {
  const [isOn, setIsOn] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const toggle = useCallback(() => {
    setIsOn((previous) => {
      try {
        localStorage.setItem(STORAGE_KEY, previous ? 'off' : 'on');
      } catch {
        // The choice then lasts for this visit only.
      }
      return !previous;
    });
  }, []);
  return { isOn, toggle };
}

interface AppliedMasteryInput {
  overlay: MasteryOverlay;
  isOn: boolean;
  nodes: KnowledgeNodeData[];
  edges: KnowledgeEdgeData[];
  flowNodes: Node<KnowledgeNodeData>[];
  flowEdges: Edge[];
}

/**
 * What the canvases draw. Only the view changes: saving and exporting keep reading the graph's own
 * nodes and edges.
 */
export function useAppliedMastery({ overlay, isOn, nodes, edges, flowNodes, flowEdges }: AppliedMasteryInput) {
  const path = overlay.learningPath?.targetCode ? overlay.learningPath.data : undefined;
  // A way being looked at needs the scores, whatever the mastery switch says.
  const isShown = (isOn || Boolean(overlay.learningPath?.targetCode)) && overlay.status === 'ready';
  const { concepts, links, isStudent } = overlay;
  // The overlay is rebuilt every render; these strings change only when its content does.
  const conceptKey = JSON.stringify(concepts);
  const linkKey = JSON.stringify(links);

  const applied = useMemo(
    () => (isShown ? applyMastery(nodes, concepts, links, isStudent) : null),
    [isShown, nodes, conceptKey, linkKey, isStudent],
  );

  const pathKey = JSON.stringify(path ?? null);
  const placed = useMemo(
    () => (applied && path ? placePath(path, applied.nodeIdByCode) : null),
    [applied, pathKey],
  );

  const view = useMemo(() => {
    if (!applied) return { sceneEdges: edges, progress: undefined, flowNodes, flowEdges };
    const progressByNodeId = new Map(
      [...applied.progressByNodeId].map(([id, progress]) => [id, { ...progress, path: placed?.marks.get(id) }]),
    );
    const { kept, added } = mergeEdges(edges, applied.prerequisiteEdges);
    const keptIds = new Set(kept.map((edge) => edge.id));
    return {
      sceneEdges: [...kept, ...added],
      progress: progressByNodeId,
      flowNodes: flowNodes.map((node) => ({
        ...node,
        data: { ...node.data, progress: progressByNodeId.get(node.id) },
      })),
      flowEdges: [
        ...flowEdges.filter((edge) => keptIds.has(edge.id)),
        ...added.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target, type: 'googleEdge', animated: true })),
      ],
    };
  }, [applied, placed, edges, flowNodes, flowEdges]);

  return { applied, placed, ...view };
}

/** What the page passes to its two layouts. */
export type MasteryViewState = ReturnType<typeof useAppliedMastery> & {
  overlay: MasteryOverlay;
  isOn: boolean;
  toggle: () => void;
};
