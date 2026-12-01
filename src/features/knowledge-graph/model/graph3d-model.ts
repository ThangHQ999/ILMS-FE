/** Pure model behind the 3D view: relation direction, layouts, edge curves and focus sets. */
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, forceZ } from 'd3-force-3d';
import type { SimNode } from 'd3-force-3d';

export type RelationGroup = 'prerequisite' | 'structure' | 'related' | 'causal';
export type Layout3D = 'constellation' | 'layers' | 'orbit';
export type Vec3 = [number, number, number];

export interface RelationEdge {
  id: string;
  source: string;
  target: string;
  rawRelation?: string;
}

export interface DrawnEdge {
  id: string;
  /** For prerequisites: the concept learned first. */
  from: string;
  /** For prerequisites: the concept that depends on `from`. */
  to: string;
  group: RelationGroup;
  isDirected: boolean;
  rawRelation: string;
  /** Position among the edges that join the same two nodes. */
  lane: number;
}

/** The backend reads `A REQUIRES B` as "A needs B", the reverse of `A PREREQUISITE B`. */
const NEEDS_TARGET_FIRST = new Set(['REQUIRES', 'DEPENDS_ON']);

const CAUSAL = new Set(['CAUSES', 'LEADS_TO', 'SOLVES', 'PRODUCES', 'YIELDS', 'APPLIES_TO', 'IMPROVES_UPON', 'STEP']);
const RELATED = new Set(['RELATED_TO', 'RELATES_TO', 'ASSOCIATED_WITH', 'CONTRASTS_WITH', 'USES']);

export function toDrawnEdges(edges: RelationEdge[], nodeIds: ReadonlySet<string>): DrawnEdge[] {
  const lanes = new Map<string, number>();
  const drawn: DrawnEdge[] = [];

  for (const edge of edges) {
    if (edge.source === edge.target || !nodeIds.has(edge.source) || !nodeIds.has(edge.target)) continue;
    const rawRelation = (edge.rawRelation ?? '').trim().toUpperCase() || 'RELATED_TO';
    const isReversed = NEEDS_TARGET_FIRST.has(rawRelation);
    const from = isReversed ? edge.target : edge.source;
    const to = isReversed ? edge.source : edge.target;

    let group: RelationGroup = 'structure';
    if (isReversed || rawRelation === 'PREREQUISITE') group = 'prerequisite';
    else if (CAUSAL.has(rawRelation)) group = 'causal';
    else if (RELATED.has(rawRelation)) group = 'related';

    const pair = JSON.stringify([from, to].sort());
    const lane = lanes.get(pair) ?? 0;
    lanes.set(pair, lane + 1);

    drawn.push({
      id: edge.id,
      from,
      to,
      group,
      isDirected: group === 'prerequisite' || group === 'causal',
      rawRelation,
      lane,
    });
  }
  return drawn;
}

function adjacency(edges: DrawnEdge[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const link = (a: string, b: string) => map.set(a, (map.get(a) ?? new Set<string>()).add(b));
  for (const edge of edges) {
    link(edge.from, edge.to);
    link(edge.to, edge.from);
  }
  return map;
}

/** Hop distance from `startId` to every node reachable from it, ignoring direction. */
export function hopDistances(startId: string, edges: DrawnEdge[]): Map<string, number> {
  const next = adjacency(edges);
  const distances = new Map<string, number>([[startId, 0]]);
  const queue = [startId];
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    const distance = distances.get(current) ?? 0;
    for (const neighbour of next.get(current) ?? []) {
      if (distances.has(neighbour)) continue;
      distances.set(neighbour, distance + 1);
      queue.push(neighbour);
    }
  }
  return distances;
}

/**
 * Learning tier of every node: one more than its deepest prerequisite. A prerequisite loop cannot be
 * ordered, so the edge that closes it is ignored.
 */
export function prerequisiteTiers(nodeIds: string[], edges: DrawnEdge[]): Map<string, number> {
  const parents = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.group !== 'prerequisite') continue;
    parents.set(edge.to, [...(parents.get(edge.to) ?? []), edge.from]);
  }
  const tiers = new Map<string, number>();
  const visiting = new Set<string>();
  const tierOf = (id: string): number => {
    const known = tiers.get(id);
    if (known !== undefined) return known;
    visiting.add(id);
    let tier = 0;
    for (const parent of parents.get(id) ?? []) {
      if (!visiting.has(parent)) tier = Math.max(tier, tierOf(parent) + 1);
    }
    visiting.delete(id);
    tiers.set(id, tier);
    return tier;
  };
  nodeIds.forEach(tierOf);
  return tiers;
}

/** Seeded generator, so a graph keeps the same shape every time it is opened. */
function seededRandom(): () => number {
  let state = 7;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function constellation(nodeIds: string[], edges: DrawnEdge[]): Map<string, Vec3> {
  const index = new Map(nodeIds.map((id, i) => [id, i]));
  const nodes: SimNode[] = nodeIds.map(() => ({}));
  const links = edges.map((edge) => ({ source: index.get(edge.from) ?? 0, target: index.get(edge.to) ?? 0 }));

  forceSimulation(nodes, 3)
    .randomSource(seededRandom())
    .force('link', forceLink(links).distance(9))
    .force('charge', forceManyBody().strength(-24))
    .force('collide', forceCollide().radius(3.4))
    .force('x', forceX(0).strength(0.1))
    // Kept fairly flat: a node behind another hides both the node and the line between them.
    .force('y', forceY(0).strength(0.18))
    .force('z', forceZ(0).strength(0.6))
    .stop()
    .tick(300);

  return new Map(nodeIds.map((id, i) => [id, [nodes[i].x ?? 0, nodes[i].y ?? 0, nodes[i].z ?? 0]]));
}

function ring(count: number, position: number, radius: number, offset = 0): [number, number] {
  const angle = (position / Math.max(count, 1)) * Math.PI * 2 + offset;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

function groupBy(nodeIds: string[], keyOf: (id: string) => number): [number, string[]][] {
  const groups = new Map<number, string[]>();
  for (const id of nodeIds) groups.set(keyOf(id), [...(groups.get(keyOf(id)) ?? []), id]);
  return [...groups.entries()].sort((a, b) => a[0] - b[0]);
}

function layers(nodeIds: string[], edges: DrawnEdge[]): Map<string, Vec3> {
  const tiers = prerequisiteTiers(nodeIds, edges);
  const groups = groupBy(nodeIds, (id) => tiers.get(id) ?? 0);
  const middle = (groups.length - 1) / 2;
  const positions = new Map<string, Vec3>();
  groups.forEach(([, ids], tier) => {
    const radius = ids.length === 1 ? 0 : Math.max(4, (ids.length * 3.2) / (Math.PI * 2));
    ids.forEach((id, i) => {
      const [x, z] = ring(ids.length, i, radius, tier * 0.7);
      positions.set(id, [x, (tier - middle) * 6, z]);
    });
  });
  return positions;
}

function orbit(nodeIds: string[], edges: DrawnEdge[], centreId: string): Map<string, Vec3> {
  const distances = hopDistances(centreId, edges);
  const furthest = Math.max(0, ...distances.values());
  // Nodes with no route to the centre go on one extra, outermost ring.
  const groups = groupBy(nodeIds, (id) => distances.get(id) ?? furthest + 1);
  const positions = new Map<string, Vec3>();
  let radius = 0;
  for (const [distance, ids] of groups) {
    if (distance > 0) radius = Math.max(radius + 7, (ids.length * 3) / (Math.PI * 2));
    ids.forEach((id, i) => {
      const [x, z] = ring(ids.length, i, radius, distance * 0.9);
      positions.set(id, [x, 0, z]);
    });
  }
  return positions;
}

export function layoutGraph(
  layout: Layout3D,
  nodeIds: string[],
  edges: DrawnEdge[],
  centreId: string | null,
): Map<string, Vec3> {
  if (nodeIds.length === 0) return new Map();
  if (layout === 'layers') return layers(nodeIds, edges);
  if (layout === 'orbit') {
    const centre = centreId && nodeIds.includes(centreId) ? centreId : nodeIds[0];
    return orbit(nodeIds, edges, centre);
  }
  return constellation(nodeIds, edges);
}

/** Control point of the quadratic curve: bowed away from the graph centre, one side per lane. */
export function curveControl(from: Vec3, to: Vec3, lane: number): Vec3 {
  const mid: Vec3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  const along: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const length = Math.hypot(...along) || 1;
  const unit: Vec3 = [along[0] / length, along[1] / length, along[2] / length];

  // Outward direction, made perpendicular to the chord.
  const project = (v: Vec3): Vec3 => {
    const dot = v[0] * unit[0] + v[1] * unit[1] + v[2] * unit[2];
    return [v[0] - dot * unit[0], v[1] - dot * unit[1], v[2] - dot * unit[2]];
  };
  let out = project(mid);
  if (Math.hypot(...out) < 0.001) out = project([0, 1, 0]);
  if (Math.hypot(...out) < 0.001) out = project([1, 0, 0]);
  const size = Math.hypot(...out) || 1;

  const bend = length * (0.14 + Math.floor(lane / 2) * 0.12) * (lane % 2 === 0 ? 1 : -1);
  return [mid[0] + (out[0] / size) * bend, mid[1] + (out[1] / size) * bend, mid[2] + (out[2] / size) * bend];
}

/** Radius of the smallest origin-centred sphere that holds every node. */
export function boundingRadius(positions: Map<string, Vec3>): number {
  let radius = 0;
  for (const position of positions.values()) radius = Math.max(radius, Math.hypot(...position));
  return radius;
}
