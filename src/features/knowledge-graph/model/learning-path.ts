/**
 * Places a learner's way to a concept onto whatever graph is on screen. The server decides the way;
 * this only matches its concept codes to node ids.
 */

export type PathStepState = 'NEW' | 'LEARNING' | 'UNCONFIRMED' | 'REVIEW' | 'MASTERED';
export type PathWarning = 'NO_PREREQUISITES' | 'PREREQUISITE_LOOP' | 'FEW_QUESTIONS';

export interface PathStep {
  conceptId: string;
  label: string;
  step: number;
  state: PathStepState;
  score: number | null;
  standard: number;
  cloCodes: string[];
  questions: number;
  /** Only on a followed path. */
  reviewDue?: boolean;
  locked?: boolean;
  /** Only in the class view. */
  assessedStudents?: number | null;
  totalStudents?: number | null;
}

export interface LearningPathData {
  targetConceptId: string;
  alreadyMet: boolean;
  startConceptId: string | null;
  /** In study order, the target last. */
  nodes: PathStep[];
  /** `source` is studied before `target`. */
  edges: { source: string; target: string }[];
  estimatedQuestions: number;
  warnings: PathWarning[];
  /** What class staff see; nothing in it belongs to one student. */
  classView?: boolean;
}

/** What a node on the way shows. */
export interface PathMark {
  step: number;
  score: number | null;
  standard: number;
}

export interface PlacedPath {
  nodeIds: string[];
  /** Keys made by `pairKey`, one per link of the way. */
  pairs: ReadonlySet<string>;
  marks: Map<string, PathMark>;
  /** Steps that have no node on the graph being shown. */
  missingIds: ReadonlySet<string>;
}

/** The same pair whichever way an edge happens to be stored. */
export const pairKey = (a: string, b: string): string => JSON.stringify([a, b].sort());

export function placePath(path: LearningPathData, nodeIdByCode: ReadonlyMap<string, string>): PlacedPath {
  const marks = new Map<string, PathMark>();
  const missingIds = new Set<string>();
  for (const node of path.nodes) {
    const nodeId = nodeIdByCode.get(node.conceptId);
    if (nodeId) marks.set(nodeId, { step: node.step, score: node.score, standard: node.standard });
    else missingIds.add(node.conceptId);
  }
  const pairs = new Set<string>();
  for (const edge of path.edges) {
    const source = nodeIdByCode.get(edge.source);
    const target = nodeIdByCode.get(edge.target);
    if (source && target) pairs.add(pairKey(source, target));
  }
  return { nodeIds: [...marks.keys()], pairs, marks, missingIds };
}
