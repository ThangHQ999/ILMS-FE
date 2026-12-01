import type { ReviewDraft } from './review-state';

export const NODE_W = 210;
export const NODE_H = 52;
const GAP_X = 170;
const GAP_Y = 30;

/**
 * Columns by how much has to be learnt first: a concept sits right of everything it requires, is a kind
 * of, is part of or uses. A cycle stops pushing after as many rounds as there are concepts.
 */
export function graphLayout(draft: ReviewDraft) {
  const column = new Map(draft.concepts.map((concept) => [concept.id, 0]));
  for (let round = 0; round < draft.concepts.length - 1; round += 1) {
    for (const { from, to, type } of draft.relations) {
      if (type === 'CONTRASTS_WITH' || !column.has(from) || !column.has(to)) continue;
      column.set(from, Math.max(column.get(from)!, Math.min(column.get(to)! + 1, draft.concepts.length - 1)));
    }
  }
  const used = [...new Set(column.values())].sort((a, b) => a - b);
  const rows = new Map<number, number>();
  const positions = new Map<string, { x: number; y: number }>();
  for (const concept of draft.concepts) {
    const at = used.indexOf(column.get(concept.id)!);
    const row = rows.get(at) ?? 0;
    rows.set(at, row + 1);
    positions.set(concept.id, { x: 20 + at * (NODE_W + GAP_X), y: 20 + row * (NODE_H + GAP_Y) });
  }
  return {
    positions,
    width: 40 + used.length * NODE_W + Math.max(0, used.length - 1) * GAP_X + 90,
    height: 40 + Math.max(1, ...rows.values()) * (NODE_H + GAP_Y),
  };
}
