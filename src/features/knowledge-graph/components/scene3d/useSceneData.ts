'use client';

import { useMemo } from 'react';
import { hopDistances, layoutGraph, toDrawnEdges, type Layout3D } from '../../model/graph3d-model';
import type { KnowledgeCategory, KnowledgeEdgeData, KnowledgeNodeData } from '../../types';
import type { NodeShape, SceneData, SceneNodeData } from './scene-types';

/** Only what the scene draws, so other sources than the document graph can feed it. */
export type SceneInputNode = Pick<KnowledgeNodeData, 'id' | 'label' | 'category' | 'isAuxiliary'>;
export type SceneInputEdge = Pick<KnowledgeEdgeData, 'id' | 'source' | 'target' | 'rawRelation'>;
export type SceneProgress = ReadonlyMap<string, NonNullable<SceneNodeData['progress']>>;

/** Above this many concepts only the best connected keep a permanent name. */
const LABEL_BUDGET = 24;

function shapeOf(node: SceneInputNode): NodeShape {
  if (node.isAuxiliary) return 'detail';
  if (node.category === 'plo') return 'topic';
  if (node.category === 'algo') return 'process';
  if (node.category === 'icpc') return 'exercise';
  return 'concept';
}

export interface SceneDataOptions {
  nodes: SceneInputNode[];
  edges: SceneInputEdge[];
  progress?: SceneProgress;
  layout: Layout3D;
  selectedId: string | null;
  hoveredId: string | null;
  category: KnowledgeCategory;
  searchQuery: string;
  isSmartDim: boolean;
  pathIds: string[] | null;
  pathPairs?: ReadonlySet<string> | null;
}

export function useSceneData({
  nodes, edges, progress, layout, selectedId, hoveredId, category, searchQuery, isSmartDim, pathIds, pathPairs = null,
}: SceneDataOptions): SceneData {
  const drawn = useMemo(() => toDrawnEdges(edges, new Set(nodes.map((n) => n.id))), [nodes, edges]);

  // Only the orbit layout depends on the selection; the others must not move when it changes.
  const centreId = layout === 'orbit' ? selectedId : null;
  const positions = useMemo(
    () => layoutGraph(layout, nodes.map((n) => n.id), drawn, centreId),
    [layout, nodes, drawn, centreId],
  );

  const sceneNodes = useMemo(() => {
    const degree = new Map<string, number>();
    for (const edge of drawn) {
      degree.set(edge.from, (degree.get(edge.from) ?? 0) + 1);
      degree.set(edge.to, (degree.get(edge.to) ?? 0) + 1);
    }
    return nodes.map((node) => ({
      id: node.id,
      label: node.label,
      shape: shapeOf(node),
      degree: degree.get(node.id) ?? 0,
      position: positions.get(node.id) ?? ([0, 0, 0] as [number, number, number]),
      progress: progress?.get(node.id),
    }));
  }, [nodes, drawn, positions, progress]);

  const litIds = useMemo(() => {
    // A learning path takes precedence over every filter: no step of it may be hidden.
    if (pathPairs) return new Set(pathIds ?? []);
    const query = searchQuery.trim().toLowerCase();
    const near = isSmartDim && hoveredId ? hopDistances(hoveredId, drawn) : null;
    if (category === 'all' && !query && !near && !pathIds?.length) return null;
    return new Set(
      nodes
        .filter(
          (node) =>
            (category === 'all' || node.category === category) &&
            (!query || node.label.toLowerCase().includes(query)) &&
            (!near || (near.get(node.id) ?? 2) <= 1) &&
            (!pathIds?.length || pathIds.includes(node.id)),
        )
        .map((node) => node.id),
    );
  }, [nodes, drawn, category, searchQuery, isSmartDim, hoveredId, pathIds, pathPairs]);

  const labelIds = useMemo(() => {
    const ranked = [...sceneNodes]
      .filter((node) => node.shape !== 'detail' || sceneNodes.length <= LABEL_BUDGET)
      .sort((a, b) => b.degree - a.degree)
      .slice(0, LABEL_BUDGET);
    const ids = new Set(ranked.map((node) => node.id));
    const focus = hoveredId ?? selectedId;
    if (focus) {
      for (const [id, distance] of hopDistances(focus, drawn)) if (distance <= 1) ids.add(id);
    }
    if (pathPairs) pathIds?.forEach((id) => ids.add(id));
    return ids;
  }, [sceneNodes, drawn, hoveredId, selectedId, pathIds, pathPairs]);

  return useMemo(
    () => ({ nodes: sceneNodes, edges: drawn, litIds, labelIds, pathIds: pathIds ?? [], pathPairs }),
    [sceneNodes, drawn, litIds, labelIds, pathIds, pathPairs],
  );
}
