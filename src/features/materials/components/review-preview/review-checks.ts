import {
  ITEM_FIELDS, PREREQUISITE_TYPES, STEP_FIELDS, liveDefinition, liveItems,
  type ReviewConcept, type ReviewDraft,
} from './review-state';

export type Severity = 'blocker' | 'warning';

export type IssueCode =
  | 'NAME_EMPTY' | 'NAME_DUPLICATE' | 'EMPTY_CONCEPT' | 'FIELD_REQUIRED' | 'STEP_REQUIRED' | 'LINK_BROKEN'
  | 'NO_DEFINITION' | 'PROCESS_WITHOUT_STEPS' | 'POSSIBLE_DUPLICATE' | 'NO_TOPIC' | 'ORPHAN'
  | 'EMPTY_GRAPH' | 'CYCLE' | 'RELATION_BROKEN';

export interface Issue {
  code: IssueCode;
  severity: Severity;
  conceptId?: string;
  /** For the message: a kind, a field, names. */
  params?: Record<string, string>;
}

const norm = (value: string) => value.normalize('NFC').split(/\s+/).filter(Boolean).join(' ').toLowerCase();
const blank = (value: string | undefined) => !(value ?? '').trim();

/**
 * What stops a concept from being approved, and what only deserves a second look. The blockers are the
 * rules the backend turns down a draft for; the structural one is ours: an example, process or exercise
 * lives inside a concept, so a concept with none left has nothing to publish.
 */
export function conceptIssues(draft: ReviewDraft, concept: ReviewConcept): Issue[] {
  const issues: Issue[] = [];
  const add = (code: IssueCode, severity: Severity, params?: Record<string, string>) =>
    issues.push({ code, severity, conceptId: concept.id, params });

  if (blank(concept.name)) add('NAME_EMPTY', 'blocker');
  else if (draft.concepts.some((other) => other.id !== concept.id && norm(other.name) === norm(concept.name))) {
    add('NAME_DUPLICATE', 'blocker', { name: concept.name.trim() });
  }

  const items = liveItems(concept);
  if (items.length === 0) add('EMPTY_CONCEPT', 'blocker');

  const processes = new Set(items.filter((item) => item.kind === 'process').map((item) => item.id));
  for (const item of items) {
    for (const spec of ITEM_FIELDS[item.kind]) {
      if (spec.required && blank(item.fields[spec.key])) add('FIELD_REQUIRED', 'blocker', { kind: item.kind, field: spec.key });
    }
    const stepSpecs = STEP_FIELDS[item.kind] ?? [];
    for (const step of item.steps) {
      if (stepSpecs.some((spec) => spec.required && blank(step.fields[spec.key]))) add('STEP_REQUIRED', 'blocker', { kind: item.kind });
    }
    if (item.link && !processes.has(item.link)) add('LINK_BROKEN', 'blocker');
    if (item.kind === 'process' && item.steps.length === 0) add('PROCESS_WITHOUT_STEPS', 'warning', { name: item.fields.name ?? '' });
  }

  if (items.length > 0 && !liveDefinition(concept)) add('NO_DEFINITION', 'warning');
  if (concept.similarTo && draft.concepts.some((other) => other.id === concept.similarTo)) {
    add('POSSIBLE_DUPLICATE', 'warning', { name: draft.concepts.find((other) => other.id === concept.similarTo)?.name ?? '' });
  }
  if (!concept.topic.trim()) add('NO_TOPIC', 'warning');
  const linked = draft.relations.some((relation) => relation.from === concept.id || relation.to === concept.id);
  if (draft.concepts.length > 1 && !linked) add('ORPHAN', 'warning');
  return issues;
}

/** A loop of "learn first" relations, as the names along it; null when there is none. */
export function prerequisiteCycle(draft: ReviewDraft): string[] | null {
  const next = new Map<string, string[]>();
  for (const relation of draft.relations) {
    if (!PREREQUISITE_TYPES.includes(relation.type)) continue;
    next.set(relation.from, [...(next.get(relation.from) ?? []), relation.to]);
  }
  const state = new Map<string, 'open' | 'done'>();
  const path: string[] = [];
  const nameOf = (id: string) => draft.concepts.find((concept) => concept.id === id)?.name ?? id;
  const visit = (id: string): string[] | null => {
    if (state.get(id) === 'done') return null;
    const at = path.indexOf(id);
    if (at >= 0) return [...path.slice(at), id].map(nameOf);
    if (state.get(id) === 'open') return null;
    state.set(id, 'open');
    path.push(id);
    for (const to of next.get(id) ?? []) {
      const found = visit(to);
      if (found) return found;
    }
    path.pop();
    state.set(id, 'done');
    return null;
  };
  for (const id of next.keys()) {
    const found = visit(id);
    if (found) return found;
  }
  return null;
}

export function draftIssues(draft: ReviewDraft): Issue[] {
  const issues: Issue[] = [];
  if (draft.concepts.length === 0) issues.push({ code: 'EMPTY_GRAPH', severity: 'blocker' });
  for (const concept of draft.concepts) issues.push(...conceptIssues(draft, concept));
  const known = new Set(draft.concepts.map((concept) => concept.id));
  for (const relation of draft.relations) {
    if (!known.has(relation.from) || !known.has(relation.to) || relation.from === relation.to) {
      issues.push({ code: 'RELATION_BROKEN', severity: 'blocker' });
    }
  }
  const cycle = prerequisiteCycle(draft);
  if (cycle) issues.push({ code: 'CYCLE', severity: 'blocker', params: { path: cycle.join(' → ') } });
  return issues;
}

export const blockersOf = (issues: Issue[]) => issues.filter((issue) => issue.severity === 'blocker');
export const warningsOf = (issues: Issue[]) => issues.filter((issue) => issue.severity === 'warning');

/** Ids of concepts that cannot be approved as they are. */
export function blockedConcepts(draft: ReviewDraft): Set<string> {
  return new Set(draft.concepts.filter((concept) => blockersOf(conceptIssues(draft, concept)).length > 0).map((c) => c.id));
}

export function canPublish(draft: ReviewDraft): boolean {
  return blockersOf(draftIssues(draft)).length === 0
    && draft.concepts.length > 0
    && draft.concepts.every((concept) => concept.status === 'approved');
}
