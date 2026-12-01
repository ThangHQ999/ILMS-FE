/**
 * Review decisions on a draft, in the shape of the graph the backend stores: concepts that own one
 * definition and any number of examples, arguments, processes and exercises, the last two with steps.
 * Pure, so the rules can be tested without the screen. Every new thing arrives with its id, chosen by the caller.
 */

export const RELATION_TYPES = ['REQUIRES', 'DEPENDS_ON', 'IS_A', 'PART_OF', 'CONTRASTS_WITH', 'USES', 'APPLIES_TO'] as const;
export type RelationType = (typeof RELATION_TYPES)[number];
/** The ones that say "learn the other first"; they must not loop. */
export const PREREQUISITE_TYPES: readonly RelationType[] = ['REQUIRES', 'DEPENDS_ON'];

export type ItemKind = 'definition' | 'example' | 'argument' | 'process' | 'exercise';
export const ITEM_KINDS: ItemKind[] = ['definition', 'example', 'argument', 'process', 'exercise'];
export type Status = 'pending' | 'approved' | 'flagged';

export interface FieldSpec {
  key: string;
  required?: boolean;
  multiline?: boolean;
  /** Kept as one item per line. */
  lines?: boolean;
}

/** What the backend allows on each node, and which of it must be filled. */
export const ITEM_FIELDS: Record<ItemKind, FieldSpec[]> = {
  definition: [{ key: 'content', required: true, multiline: true }, { key: 'conditions', lines: true, multiline: true }, { key: 'exceptions', lines: true, multiline: true }],
  example: [{ key: 'title' }, { key: 'explanation', required: true, multiline: true }, { key: 'code_snippet', multiline: true }],
  argument: [{ key: 'hypothesis', multiline: true }, { key: 'evidence', required: true, multiline: true }, { key: 'conclusion', multiline: true }],
  process: [{ key: 'name', required: true }, { key: 'description', multiline: true }],
  exercise: [{ key: 'title' }, { key: 'content', required: true, multiline: true }, { key: 'difficulty' }],
};
export const STEP_FIELDS: Partial<Record<ItemKind, FieldSpec[]>> = {
  process: [{ key: 'action', required: true, multiline: true }, { key: 'hint_prompt' }],
  exercise: [
    { key: 'action', required: true, multiline: true }, { key: 'expected_outcome' },
    { key: 'socratic_question' }, { key: 'common_mistake' },
  ],
};
export const HAS_STEPS = (kind: ItemKind) => kind in STEP_FIELDS;

export interface ReviewStep {
  id: string;
  fields: Record<string, string>;
  /** The stored node, so what the screen does not show is kept. */
  raw?: Record<string, unknown>;
}

export interface ReviewItem {
  id: string;
  kind: ItemKind;
  fields: Record<string, string>;
  steps: ReviewStep[];
  /** An exercise's process: the id of a process item of the same concept. */
  link?: string;
  /** The sentence of the document the item was taken from. */
  source: string;
  isDropped?: boolean;
  /** Changed by the reviewer, so the sentence beside it no longer says exactly this. */
  edited?: boolean;
  raw?: Record<string, unknown>;
}

export interface ReviewConcept {
  id: string;
  name: string;
  /** Name of the topic (lesson) it belongs to; empty when none. */
  topic: string;
  status: Status;
  items: ReviewItem[];
  /** A concept that looks like the same one under another name. */
  similarTo?: string;
  raw?: Record<string, unknown>;
}

export interface ReviewRelation {
  id: string;
  from: string;
  to: string;
  type: RelationType;
  source: string;
  raw?: Record<string, unknown>;
}

export interface ReviewDraft {
  concepts: ReviewConcept[];
  relations: ReviewRelation[];
  /** Stored topics, with their source chunks; a topic is named by its concepts, not edited here. */
  topics: Record<string, unknown>[];
}

export type ReviewAction =
  | { type: 'status'; id: string; status: Status }
  | { type: 'approveAll'; skip: ReadonlySet<string> }
  | { type: 'rename'; id: string; name: string }
  | { type: 'setTopic'; id: string; topic: string }
  | { type: 'toggleItem'; id: string; itemId: string }
  | { type: 'replaceItem'; id: string; itemId: string; fields: Record<string, string>; steps: ReviewStep[]; link?: string }
  | { type: 'addItem'; id: string; item: Pick<ReviewItem, 'id' | 'kind' | 'fields'> & { steps?: ReviewStep[] } }
  | { type: 'addConcept'; id: string; name: string; topic: string }
  | { type: 'moveItem'; from: string; itemId: string; to: string }
  | { type: 'merge'; from: string; into: string }
  | { type: 'remove'; id: string }
  | { type: 'reverse'; relationId: string }
  | { type: 'retype'; relationId: string; relationType: RelationType }
  | { type: 'removeRelation'; relationId: string }
  | { type: 'addRelation'; relationId: string; from: string; to: string; relationType: RelationType };

export const liveItems = (concept: ReviewConcept) => concept.items.filter((item) => !item.isDropped);
export const liveDefinition = (concept: ReviewConcept) => liveItems(concept).find((item) => item.kind === 'definition');
/** One entry per non-empty line. */
export const splitLines = (text: string): string[] => text.split('\n').map((line) => line.trim()).filter(Boolean);
export const emptyFields = (specs: FieldSpec[]) => Object.fromEntries(specs.map((spec) => [spec.key, '']));

const reopen = (status: Status): Status => (status === 'approved' ? 'pending' : status);

const editConcept = (draft: ReviewDraft, id: string, edit: (concept: ReviewConcept) => ReviewConcept): ReviewDraft => ({
  ...draft,
  concepts: draft.concepts.map((concept) => (concept.id === id ? edit(concept) : concept)),
});

/** One relation per ordered pair and kind, and none from a concept to itself. */
function tidyRelations(relations: ReviewRelation[]): ReviewRelation[] {
  const seen = new Set<string>();
  return relations.filter((relation) => {
    const key = `${relation.from}>${relation.to}>${relation.type}`;
    if (relation.from === relation.to || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** A concept has one definition: a second one is written under the first. */
function joinDefinitions(into: ReviewItem, other: ReviewItem): ReviewItem {
  const join = (key: string, glue: string) =>
    [into.fields[key], other.fields[key]].map((value) => (value ?? '').trim()).filter(Boolean).join(glue);
  return {
    ...into,
    fields: { ...into.fields, content: join('content', '\n\n'), conditions: join('conditions', '\n'), exceptions: join('exceptions', '\n') },
    edited: true,
  };
}

/** Adds items to a concept, folding a second definition into the one it has. */
function receive(concept: ReviewConcept, incoming: ReviewItem[]): ReviewItem[] {
  let items = [...concept.items];
  for (const item of incoming) {
    const at = items.findIndex((existing) => existing.kind === 'definition' && !existing.isDropped);
    items = item.kind === 'definition' && !item.isDropped && at >= 0
      ? items.map((existing, index) => (index === at ? joinDefinitions(existing, item) : existing))
      : [...items, item];
  }
  return items;
}

/** An exercise that pointed at a process which is gone points at nothing. */
function unlinkMissing(items: ReviewItem[]): ReviewItem[] {
  const processes = new Set(items.filter((item) => item.kind === 'process' && !item.isDropped).map((item) => item.id));
  return items.map((item) => (item.link && !processes.has(item.link) ? { ...item, link: undefined } : item));
}

export function reviewReducer(draft: ReviewDraft, action: ReviewAction): ReviewDraft {
  switch (action.type) {
    case 'status':
      return editConcept(draft, action.id, (concept) => ({ ...concept, status: action.status }));
    case 'approveAll':
      // What the reviewer marked as needing work, and what cannot pass, stays as it is.
      return {
        ...draft,
        concepts: draft.concepts.map((concept) =>
          concept.status === 'pending' && !action.skip.has(concept.id) ? { ...concept, status: 'approved' } : concept),
      };
    case 'rename':
      return editConcept(draft, action.id, (concept) => ({ ...concept, name: action.name }));
    case 'setTopic':
      return editConcept(draft, action.id, (concept) => ({ ...concept, topic: action.topic, status: reopen(concept.status) }));
    case 'toggleItem':
      return editConcept(draft, action.id, (concept) => ({
        ...concept,
        status: reopen(concept.status),
        items: unlinkMissing(concept.items.map((item) => (item.id === action.itemId ? { ...item, isDropped: !item.isDropped } : item))),
      }));
    case 'replaceItem':
      return editConcept(draft, action.id, (concept) => ({
        ...concept,
        // Its content changed, so it has to be looked at again.
        status: reopen(concept.status),
        items: concept.items.map((item) =>
          item.id === action.itemId
            ? { ...item, fields: action.fields, steps: HAS_STEPS(item.kind) ? action.steps : [], link: item.kind === 'exercise' ? action.link : undefined, edited: true }
            : item),
      }));
    case 'addItem': {
      const concept = draft.concepts.find((other) => other.id === action.id);
      if (!concept) return draft;
      // A second definition would silently replace the first: refuse, the screen edits the one there.
      if (action.item.kind === 'definition' && liveDefinition(concept)) return draft;
      return editConcept(draft, action.id, (target) => ({
        ...target,
        status: reopen(target.status),
        items: [...target.items, { source: '', edited: true, steps: [], ...action.item }],
      }));
    }
    case 'addConcept': {
      const name = action.name.trim();
      if (!name || draft.concepts.some((concept) => concept.name.trim().toLowerCase() === name.toLowerCase())) return draft;
      return { ...draft, concepts: [...draft.concepts, { id: action.id, name, topic: action.topic, status: 'pending', items: [] }] };
    }
    case 'moveItem': {
      const moved = draft.concepts.find((concept) => concept.id === action.from)?.items.find((item) => item.id === action.itemId);
      if (!moved || action.from === action.to || !draft.concepts.some((concept) => concept.id === action.to)) return draft;
      // The process it used stays behind, so an exercise that moves no longer points at it.
      const carried = { ...moved, link: undefined, edited: true };
      return {
        ...draft,
        concepts: draft.concepts.map((concept) => {
          if (concept.id === action.from) {
            return { ...concept, status: reopen(concept.status), items: unlinkMissing(concept.items.filter((item) => item.id !== action.itemId)) };
          }
          if (concept.id === action.to) return { ...concept, status: reopen(concept.status), items: receive(concept, [carried]) };
          return concept;
        }),
      };
    }
    case 'merge': {
      const gone = draft.concepts.find((concept) => concept.id === action.from);
      if (!gone || action.from === action.into || !draft.concepts.some((c) => c.id === action.into)) return draft;
      const swap = (id: string) => (id === action.from ? action.into : id);
      return {
        ...draft,
        concepts: draft.concepts
          .filter((concept) => concept.id !== action.from)
          .map((concept) => ({
            ...concept,
            // Its content changed, so the target needs another look.
            ...(concept.id === action.into ? { items: receive(concept, gone.items), status: 'pending' as const } : {}),
            similarTo: concept.similarTo && swap(concept.similarTo) !== concept.id ? swap(concept.similarTo) : undefined,
          })),
        relations: tidyRelations(draft.relations.map((r) => ({ ...r, from: swap(r.from), to: swap(r.to) }))),
      };
    }
    case 'remove':
      return {
        ...draft,
        concepts: draft.concepts
          .filter((concept) => concept.id !== action.id)
          .map((concept) => (concept.similarTo === action.id ? { ...concept, similarTo: undefined } : concept)),
        relations: draft.relations.filter((r) => r.from !== action.id && r.to !== action.id),
      };
    case 'reverse':
      return {
        ...draft,
        relations: tidyRelations(draft.relations.map((r) => (r.id === action.relationId ? { ...r, from: r.to, to: r.from } : r))),
      };
    case 'retype':
      return {
        ...draft,
        relations: tidyRelations(draft.relations.map((r) => (r.id === action.relationId ? { ...r, type: action.relationType } : r))),
      };
    case 'removeRelation':
      return { ...draft, relations: draft.relations.filter((r) => r.id !== action.relationId) };
    case 'addRelation':
      return {
        ...draft,
        relations: tidyRelations([
          ...draft.relations,
          { id: action.relationId, from: action.from, to: action.to, type: action.relationType, source: '' },
        ]),
      };
  }
}

export function progressOf(draft: ReviewDraft) {
  const approved = draft.concepts.filter((concept) => concept.status === 'approved').length;
  return { approved, total: draft.concepts.length, isComplete: draft.concepts.length > 0 && approved === draft.concepts.length };
}

/** The next concept still waiting, looking forward from the current one and then from the top. */
export function nextPending(draft: ReviewDraft, currentId: string): string | null {
  const at = draft.concepts.findIndex((concept) => concept.id === currentId);
  const order = [...draft.concepts.slice(at + 1), ...draft.concepts.slice(0, at + 1)];
  return order.find((concept) => concept.id !== currentId && concept.status === 'pending')?.id ?? null;
}
