import type { ValidationIssue } from '../schemas/ingestion.schema';

export type DraftNodeKind =
  | 'concept'
  | 'topic'
  | 'definition'
  | 'process'
  | 'step'
  | 'exercise'
  | 'example'
  | 'argument';

export interface DraftNodeRef {
  kind: DraftNodeKind;
  /** 1-based position among its siblings. */
  position: number;
  name: string;
  /** The concept this node is, or belongs to. */
  conceptName: string;
}

export interface DraftIssue {
  id: string;
  message: string;
  node: DraftNodeRef | null;
}

export interface DraftIssueGroup {
  code: string;
  isBlocker: boolean;
  items: DraftIssue[];
}

const CHILDREN: Array<[string, DraftNodeKind, string?]> = [
  ['processes', 'process', 'steps'],
  ['exercises', 'exercise', 'exercise_steps'],
  ['examples', 'example'],
  ['arguments', 'argument'],
];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function list(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Maps node ids, as the validator reports them in `targetId`, to something a teacher can recognise. */
export function indexDraftNodes(graph: Record<string, unknown> | null | undefined): Map<string, DraftNodeRef> {
  const index = new Map<string, DraftNodeRef>();
  const add = (node: Record<string, unknown>, kind: DraftNodeKind, position: number, conceptName: string) => {
    if (typeof node.id === 'string') {
      index.set(node.id, { kind, position, conceptName, name: text(node.name) || text(node.title) });
    }
  };

  list(graph?.entities).forEach((entity, i) => {
    const concept = text(entity.name);
    add(entity, 'concept', i + 1, concept);
    if (entity.definition) add(record(entity.definition), 'definition', 1, concept);
    for (const [field, kind, stepField] of CHILDREN) {
      list(entity[field]).forEach((child, j) => {
        add(child, kind, j + 1, concept);
        if (stepField) list(child[stepField]).forEach((step, k) => add(step, 'step', k + 1, concept));
      });
    }
  });
  list(graph?.topics).forEach((topic, i) => add(topic, 'topic', i + 1, ''));
  return index;
}

/** Groups issues by code, blockers first. */
export function groupDraftIssues(
  blockers: ValidationIssue[],
  warnings: ValidationIssue[],
  graph: Record<string, unknown> | null | undefined
): DraftIssueGroup[] {
  const nodes = indexDraftNodes(graph);
  const groups = new Map<string, DraftIssueGroup>();
  const add = (issue: ValidationIssue, isBlocker: boolean, position: number) => {
    const code = issue.code || 'OTHER';
    const key = `${isBlocker}:${code}`;
    const group = groups.get(key) ?? { code, isBlocker, items: [] };
    const targetId = typeof issue.targetId === 'string' ? issue.targetId : '';
    group.items.push({
      id: typeof issue.id === 'string' ? issue.id : `${key}:${position}`,
      message: issue.message || issue.reason || '',
      node: nodes.get(targetId) ?? null,
    });
    groups.set(key, group);
  };
  blockers.forEach((issue, i) => add(issue, true, i));
  warnings.forEach((issue, i) => add(issue, false, i));
  return [...groups.values()];
}

/** The backend publishes only when every non-blocking issue is acknowledged by id. */
export function acknowledgeableIds(warnings: ValidationIssue[]): string[] {
  return [...new Set(warnings.flatMap((issue) => (typeof issue.id === 'string' ? [issue.id] : [])))];
}
