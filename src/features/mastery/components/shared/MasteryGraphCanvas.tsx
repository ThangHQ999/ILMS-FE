'use client';

import '@xyflow/react/dist/style.css';
import { Background, Controls, MarkerType, MiniMap, ReactFlow, type Edge } from '@xyflow/react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import {
  LARGE_GRAPH_NODES,
  layoutGraph,
  rootCauseEdgeKeys,
  type GraphEdgeData,
  type GraphNodeData,
} from '../../utils/graph-layout';
import type { GraphHeatmap } from '../../schemas/mastery.schema';
import { MasteryGraphNode, type MasteryFlowNode } from './MasteryGraphNode';

const NODE_TYPES = { mastery: MasteryGraphNode };

interface MasteryGraphCanvasProps {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  rootCauseHints: GraphHeatmap['rootCauseHints'];
  onSelect: (conceptId: string) => void;
}

export function MasteryGraphCanvas({ nodes, edges, rootCauseHints, onSelect }: MasteryGraphCanvasProps) {
  const t = useTranslations('mastery.graph');
  const { resolvedTheme } = useTheme();
  const positions = layoutGraph(nodes, edges);
  const causes = rootCauseEdgeKeys(rootCauseHints);
  const isLarge = nodes.length > LARGE_GRAPH_NODES;

  const flowNodes: MasteryFlowNode[] = nodes.map((concept) => ({
    id: concept.id,
    type: 'mastery',
    position: positions.get(concept.id) ?? { x: 0, y: 0 },
    data: { concept, onSelect },
  }));
  const flowEdges: Edge[] = edges.map((edge) => {
    const isCause = causes.has(`${edge.source}>${edge.target}`);
    const color = isCause ? '#ef4444' : '#8e918f';
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      markerEnd: { type: MarkerType.ArrowClosed, color },
      style: {
        stroke: color,
        strokeWidth: isCause ? 2.5 : 1.5,
        strokeDasharray: edge.isPrerequisite ? undefined : '4 4',
      },
    };
  });

  return (
    <div
      role="group"
      aria-label={t('canvasLabel')}
      className="h-[560px] overflow-hidden rounded-3xl bg-surface shadow-sm dark:shadow-none"
    >
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={NODE_TYPES}
        colorMode={resolvedTheme === 'dark' ? 'dark' : 'light'}
        nodesDraggable={false}
        nodesConnectable={false}
        // The button inside each node is the focus target.
        nodesFocusable={false}
        edgesFocusable={false}
        onlyRenderVisibleElements={isLarge}
        minZoom={0.2}
        fitView
        fitViewOptions={{ maxZoom: 1 }}
      >
        <Background />
        <Controls showInteractive={false} />
        {!isLarge && <MiniMap pannable nodeColor="#8e918f" className="!hidden sm:!block" />}
      </ReactFlow>
    </div>
  );
}
