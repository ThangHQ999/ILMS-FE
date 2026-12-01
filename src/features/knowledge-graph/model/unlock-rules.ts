/**
 * Which concepts a learner has unlocked. A guide only: nothing is blocked on the server.
 * Mastery comes from the backend; these rules only read it.
 */

/** Same marks as the backend's PROFICIENT and MASTERED levels (EMA engine). */
export const PASS_MARK = 70;
export const MASTERED_MARK = 85;

export type ConceptState = 'locked' | 'ready' | 'learning' | 'passed' | 'mastered' | 'noQuestions';

export interface MasteryConcept {
  id: string;
  label: string;
  percent?: number | null;
  evidenceCount?: number | null;
  hasQuestions?: boolean | null;
  /** A learner can start practising it. Unknown on older servers. */
  hasPracticeQuestions?: boolean | null;
  isForgetting?: boolean | null;
}

export interface MasteryLink {
  id: string;
  /** For prerequisite links: the concept learned first. */
  source: string;
  target: string;
  relation: string;
  isPrerequisite: boolean;
  prerequisiteId?: string | null;
}

export interface ConceptProgress {
  state: ConceptState;
  /** Prerequisites still to pass; empty unless the concept is locked. */
  blockerIds: string[];
  needsReview: boolean;
}

export interface UnlockResult {
  progress: Map<string, ConceptProgress>;
  unlockedCount: number;
  passedCount: number;
  /** The open, unfinished concept that most others depend on. */
  nextId: string | null;
}

function hasEvidence(concept: MasteryConcept): boolean {
  return (concept.evidenceCount ?? 0) > 0 || concept.percent != null;
}

/** Whether a learner with no score yet has a way to get one. */
export function canStartPractising(concept: MasteryConcept): boolean {
  return concept.hasPracticeQuestions ?? concept.hasQuestions !== false;
}

function reachable(start: string, next: Map<string, string[]>): Set<string> {
  const seen = new Set<string>();
  const queue = [...(next.get(start) ?? [])];
  while (queue.length > 0) {
    const id = queue.pop() as string;
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...(next.get(id) ?? []));
  }
  return seen;
}

/**
 * @param isLocking false for people who are not learning the course (class averages): nothing locks.
 */
export function evaluateUnlocks(
  concepts: MasteryConcept[],
  links: MasteryLink[],
  isLocking = true,
): UnlockResult {
  const byId = new Map(concepts.map((concept) => [concept.id, concept]));
  const parents = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  for (const link of links) {
    if (!link.isPrerequisite || !byId.has(link.source) || !byId.has(link.target)) continue;
    parents.set(link.target, [...(parents.get(link.target) ?? []), link.source]);
    children.set(link.source, [...(children.get(link.source) ?? []), link.target]);
  }
  const dependents = new Map(concepts.map((c) => [c.id, reachable(c.id, children)]));

  /** Unmet prerequisites of `id`. One that cannot be practised is looked through. */
  const blockers = (id: string, visited: Set<string>): string[] =>
    (parents.get(id) ?? []).flatMap((parentId) => {
      // A link inside a prerequisite loop can never be satisfied, so it does not lock.
      if (visited.has(parentId) || dependents.get(id)?.has(parentId)) return [];
      visited.add(parentId);
      const parent = byId.get(parentId) as MasteryConcept;
      if (!canStartPractising(parent) && !hasEvidence(parent)) return blockers(parentId, visited);
      return (parent.percent ?? 0) >= PASS_MARK ? [] : [parentId];
    });

  const progress = new Map<string, ConceptProgress>();
  for (const concept of concepts) {
    const percent = concept.percent ?? 0;
    // Work already done on a concept keeps it open, even if a prerequisite score later drops.
    const blockerIds = !isLocking || hasEvidence(concept) ? [] : [...new Set(blockers(concept.id, new Set([concept.id])))];

    let state: ConceptState;
    if (hasEvidence(concept)) {
      state = percent >= MASTERED_MARK ? 'mastered' : percent >= PASS_MARK ? 'passed' : 'learning';
    } else if (!canStartPractising(concept)) {
      state = 'noQuestions';
    } else {
      state = blockerIds.length > 0 ? 'locked' : 'ready';
    }
    progress.set(concept.id, {
      state,
      blockerIds: state === 'locked' ? blockerIds : [],
      needsReview: Boolean(concept.isForgetting) && percent >= PASS_MARK,
    });
  }

  const states = [...progress.values()].map((item) => item.state);
  const next = concepts
    .filter((c) => ['ready', 'learning'].includes(progress.get(c.id)?.state ?? ''))
    .sort((a, b) => (dependents.get(b.id)?.size ?? 0) - (dependents.get(a.id)?.size ?? 0))[0];

  return {
    progress,
    unlockedCount: states.filter((state) => state !== 'locked').length,
    passedCount: states.filter((state) => state === 'passed' || state === 'mastered').length,
    nextId: next?.id ?? null,
  };
}
