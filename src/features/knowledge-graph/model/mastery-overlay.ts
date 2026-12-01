/**
 * Lays a learner's mastery over whatever graph is on screen. Mastery is measured per canonical concept
 * code, so a node takes part only when its code is one the course has.
 */
import type { LearningPathData, PathMark } from './learning-path';
import { evaluateUnlocks, type ConceptProgress, type MasteryConcept, type MasteryLink, type UnlockResult } from './unlock-rules';

export type MasteryStatusKind = 'noCourse' | 'noClass' | 'loading' | 'error' | 'noGraph' | 'ready';

/** A learner's way to one concept. Reading it stores nothing. */
export interface LearningPathControl {
  targetCode: string | null;
  data?: LearningPathData;
  isLoading: boolean;
  errorCode?: string;
  show: (conceptCode: string) => void;
  close: () => void;
  retry: () => void;
  /** The concept whose path the student follows, if any. */
  followedCode: string | null;
  follow: (standard?: number) => void;
  stop: () => void;
  isSaving: boolean;
}

/** Supplied by the route, which is the only place that may combine this feature with mastery. */
export interface MasteryOverlay {
  status: MasteryStatusKind;
  /** True for a learner looking at their own mastery; false for a class average. */
  isStudent: boolean;
  classes: { key: string; label: string }[];
  classKey: string;
  onSelectClass: (key: string) => void;
  onRetry: () => void;
  concepts: MasteryConcept[];
  links: MasteryLink[];
  /** Absent for people who are not learning the course. */
  onPractice?: (conceptCode: string) => void;
  isStartingPractice: boolean;
  /** A learner's own way, or for class staff a read-only look with the class average. */
  learningPath?: LearningPathControl;
  /** Absent for learners. */
  prerequisiteActions?: {
    add: (prerequisiteCode: string, conceptCode: string) => void;
    remove: (linkId: string) => void;
    isSaving: boolean;
  };
}

export type UseMasteryOverlay = (courseId: string | null) => MasteryOverlay;

export interface OverlayNode {
  id: string;
  canonicalCode?: string;
  isAuxiliary?: boolean;
}

export interface OverlayEdge {
  id: string;
  source: string;
  target: string;
  rawRelation?: string;
}

export type NodeProgress = ConceptProgress & { percent: number; path?: PathMark };

export interface AppliedMastery {
  result: UnlockResult;
  progressByNodeId: Map<string, NodeProgress>;
  codeByNodeId: Map<string, string>;
  nodeIdByCode: Map<string, string>;
  /** Prerequisite links between nodes on screen, to be drawn in place of the same pairs. */
  prerequisiteEdges: (OverlayEdge & { rawRelation: string })[];
}

const PREREQUISITE_NAMES = new Set(['PREREQUISITE', 'REQUIRES', 'DEPENDS_ON']);
const pairOf = (a: string, b: string) => JSON.stringify([a, b].sort());

export function applyMastery(
  nodes: OverlayNode[],
  concepts: MasteryConcept[],
  links: MasteryLink[],
  isLocking: boolean,
): AppliedMastery {
  const result = evaluateUnlocks(concepts, links, isLocking);
  const byCode = new Map(concepts.map((concept) => [concept.id, concept]));
  const progressByNodeId = new Map<string, NodeProgress>();
  const codeByNodeId = new Map<string, string>();
  const nodeIdByCode = new Map<string, string>();

  for (const node of nodes) {
    const code = node.canonicalCode || node.id;
    const progress = result.progress.get(code);
    // Definitions, steps and excerpts can share their parent's code; only the concept itself counts.
    if (node.isAuxiliary || !progress || nodeIdByCode.has(code)) continue;
    codeByNodeId.set(node.id, code);
    nodeIdByCode.set(code, node.id);
    progressByNodeId.set(node.id, { ...progress, percent: byCode.get(code)?.percent ?? 0 });
  }

  const prerequisiteEdges = links.flatMap((link) => {
    const source = nodeIdByCode.get(link.source);
    const target = nodeIdByCode.get(link.target);
    return link.isPrerequisite && source && target
      ? [{ id: `mastery:${link.id}`, source, target, rawRelation: 'PREREQUISITE' }]
      : [];
  });

  return { result, progressByNodeId, codeByNodeId, nodeIdByCode, prerequisiteEdges };
}

/** The graph's own edges, minus prerequisite ones the mastery data already draws, plus the latter. */
export function mergeEdges<E extends OverlayEdge>(edges: E[], applied: AppliedMastery['prerequisiteEdges']) {
  const covered = new Set(applied.map((edge) => pairOf(edge.source, edge.target)));
  const kept = edges.filter(
    (edge) =>
      !(PREREQUISITE_NAMES.has((edge.rawRelation ?? '').toUpperCase()) && covered.has(pairOf(edge.source, edge.target))),
  );
  return { kept, added: applied };
}
