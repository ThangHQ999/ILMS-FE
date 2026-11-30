/** Pure helpers for the read-only concept graph: placement, filtering and root-cause edges. */
import type { GraphHeatmap } from '../schemas/mastery.schema';

export type GraphNodeData = GraphHeatmap['nodes'][number];
export type GraphEdgeData = GraphHeatmap['edges'][number];

const COLUMN_WIDTH = 260;
const ROW_HEIGHT = 96;
/** Beyond this the canvas only renders what is visible (PRD §9 #14). */
export const LARGE_GRAPH_NODES = 200;

/** Column = longest chain of prerequisites leading to the node; cycles are cut where they close. */
export function layoutGraph(
  nodes: GraphNodeData[],
  edges: GraphEdgeData[]
): Map<string, { x: number; y: number }> {
  const ids = new Set(nodes.map((node) => node.id));
  const parents = new Map<string, string[]>();
  for (const edge of edges) {
    if (!edge.isPrerequisite || !ids.has(edge.source) || !ids.has(edge.target)) continue;
    parents.set(edge.target, [...(parents.get(edge.target) ?? []), edge.source]);
  }

  const depths = new Map<string, number>();
  const visiting = new Set<string>();
  const depthOf = (id: string): number => {
    const known = depths.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const depth = Math.max(0, ...(parents.get(id) ?? []).map((parent) => depthOf(parent) + 1));
    visiting.delete(id);
    depths.set(id, depth);
    return depth;
  };

  const rows = new Map<number, number>();
  return new Map(
    nodes.map((node) => {
      const column = depthOf(node.id);
      const row = rows.get(column) ?? 0;
      rows.set(column, row + 1);
      return [node.id, { x: column * COLUMN_WIDTH, y: row * ROW_HEIGHT }];
    })
  );
}

export function isWeakNode(node: GraphNodeData): boolean {
  return node.mastery.masteryStatus === 'WEAK' || node.mastery.masteryStatus === 'DEVELOPING';
}

export function filterWeakGraph(
  nodes: GraphNodeData[],
  edges: GraphEdgeData[]
): { nodes: GraphNodeData[]; edges: GraphEdgeData[] } {
  const kept = nodes.filter(isWeakNode);
  const ids = new Set(kept.map((node) => node.id));
  return { nodes: kept, edges: edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
}

/** `source>target` keys of the edges that explain a gap. */
export function rootCauseEdgeKeys(hints: GraphHeatmap['rootCauseHints']): Set<string> {
  return new Set(
    hints.flatMap((hint) => hint.weakPrerequisiteIds.map((id) => `${id}>${hint.conceptId}`))
  );
}

export function weakPrerequisiteLabels(graph: GraphHeatmap, conceptId: string): string[] {
  const labels = new Map(graph.nodes.map((node) => [node.conceptId, node.label]));
  const hint = graph.rootCauseHints.find((item) => item.conceptId === conceptId);
  return (hint?.weakPrerequisiteIds ?? []).map((id) => labels.get(id) ?? id);
}
