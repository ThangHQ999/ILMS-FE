import {
  ITEM_FIELDS, RELATION_TYPES, STEP_FIELDS, liveDefinition, liveItems, splitLines,
  type FieldSpec, type ItemKind, type RelationType, type ReviewConcept, type ReviewDraft, type ReviewItem,
  type ReviewRelation, type ReviewStep,
} from './review-state';

/** The nested graph the backend stores: topics, concepts with their nodes, and relations by id. */
export type StoredGraph = Record<string, unknown>;
type Node = Record<string, unknown>;

const record = (value: unknown): Node => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Node) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

function readFields(node: Node, specs: FieldSpec[]): Record<string, string> {
  return Object.fromEntries(specs.map((spec) => [
    spec.key,
    spec.lines ? list(node[spec.key]).map(text).join('\n') : text(node[spec.key]),
  ]));
}

/** Only what the reviewer typed, plus whatever the stored node already carried, so no noise is added. */
function writeFields(raw: Node | undefined, fields: Record<string, string>, specs: FieldSpec[]): Node {
  const out: Node = {};
  for (const spec of specs) {
    const value = fields[spec.key] ?? '';
    if (spec.lines) out[spec.key] = splitLines(value);
    else if (value.trim() || spec.required || (raw && spec.key in raw)) out[spec.key] = value.trim();
  }
  return out;
}

/** A node without an id of its own is left without one: the backend gives it a stable one. */
const idOf = (raw: Node | undefined, id: string): Node => (raw ? (typeof raw.id === 'string' ? { id: raw.id } : {}) : { id });

const ITEM_COLLECTIONS: Record<Exclude<ItemKind, 'definition'>, string> = {
  example: 'examples', argument: 'arguments', process: 'processes', exercise: 'exercises',
};

/**
 * @param sources what each claim said in the document, to put the sentence beside what was taken from it
 */
export function fromGraph(graph: StoredGraph, sources: Record<string, string> = {}): ReviewDraft {
  const topics = list(graph.topics).map(record);
  const entities = list(graph.entities).map(record);
  const sourceOf = (node: Node) =>
    list(node.source_claim_ids).map((id) => sources[text(id)]).find(Boolean) ?? '';

  const concepts: ReviewConcept[] = entities.map((entity, index) => {
    const id = text(entity.id) || `entity:${index}`;
    const name = text(entity.name);
    const items: ReviewItem[] = [];
    const definition = record(entity.definition);
    if (Object.keys(definition).length > 0) {
      items.push({ id: text(definition.id) || `${id}:definition`, kind: 'definition', fields: readFields(definition, ITEM_FIELDS.definition),
        steps: [], source: sourceOf(definition) || sourceOf(entity), raw: definition });
    }
    for (const kind of ['example', 'argument', 'process', 'exercise'] as const) {
      list(entity[ITEM_COLLECTIONS[kind]]).map(record).forEach((node, position) => {
        const stepSpecs = STEP_FIELDS[kind];
        const stored = kind === 'process' ? list(node.steps) : list(node.exercise_steps);
        const steps: ReviewStep[] = !stepSpecs ? [] : stored.map(record)
          .sort((a, b) => (Number(a.step_number) || 0) - (Number(b.step_number) || 0))
          .map((step, at) => ({ id: text(step.id) || `${text(node.id)}:step:${at}`, fields: readFields(step, stepSpecs), raw: step }));
        items.push({
          id: text(node.id) || `${id}:${ITEM_COLLECTIONS[kind]}:${position}`, kind, fields: readFields(node, ITEM_FIELDS[kind]), steps,
          link: kind === 'exercise' ? text(node.process_id) || undefined : undefined, source: sourceOf(node), raw: node,
        });
      });
    }
    const topic = topics.find((candidate) => list(candidate.concepts_included).map(text).includes(name));
    return { id, name, topic: text(topic?.name), status: 'pending', items, raw: entity };
  });

  const byId = new Map(concepts.map((concept) => [concept.id, concept]));
  const byName = new Map(concepts.map((concept) => [concept.name.trim().toLowerCase(), concept]));
  const relations: ReviewRelation[] = [];
  list(graph.knowledge_relations).map(record).forEach((edge, index) => {
    const from = byId.get(text(edge.source_id)) ?? byName.get(text(edge.source).trim().toLowerCase());
    const to = byId.get(text(edge.target_id)) ?? byName.get(text(edge.target).trim().toLowerCase());
    const type = (text(edge.kind) || text(edge.relation_type)).toUpperCase();
    if (!from || !to || !(RELATION_TYPES as readonly string[]).includes(type)) return;
    relations.push({ id: text(edge.id) || `relation:${index}`, from: from.id, to: to.id, type: type as RelationType,
      source: text(edge.description), raw: edge });
  });
  return { concepts: markSimilar(concepts), relations, topics };
}

const squash = (name: string) => name.normalize('NFC').split(/\s+/).filter(Boolean).join(' ').toLowerCase();

/** Two names where one is the other with more words after it: likely the same concept said twice. */
export function markSimilar(concepts: ReviewConcept[]): ReviewConcept[] {
  return concepts.map((concept) => {
    const mine = squash(concept.name);
    const twin = concepts.find((other) => {
      const theirs = squash(other.name);
      return other.id !== concept.id && mine && theirs && (theirs.startsWith(`${mine} `) || mine.startsWith(`${theirs} `));
    });
    return twin ? { ...concept, similarTo: twin.id } : concept;
  });
}

/**
 * The graph to save: everything the reviewer left, in the stored shape, with steps numbered from 1.
 * Topics keep their source chunks and list only the concepts that belong to them; a topic left with
 * none would be refused by the backend, so it goes.
 */
export function toGraph(draft: ReviewDraft, base: StoredGraph): StoredGraph {
  const entities = draft.concepts.map((concept) => {
    const raw = concept.raw;
    const items = liveItems(concept);
    const processIds = new Map(items.filter((item) => item.kind === 'process').map((item) => [item.id, text(idOf(item.raw, item.id).id)]));
    const entity: Node = { ...raw, ...idOf(raw, concept.id), name: concept.name.trim() };

    const definition = liveDefinition(concept);
    const oldDefinition = text(record(raw?.definition).content);
    if (definition) {
      const written: Node = { ...definition.raw, ...idOf(definition.raw, definition.id),
        ...writeFields(definition.raw, definition.fields, ITEM_FIELDS.definition) };
      entity.definition = written;
      // The summary follows the definition when that changed, unless someone gave it words of its own.
      if (text(written.content) !== oldDefinition && (!text(raw?.description) || text(raw?.description) === oldDefinition)) {
        entity.description = text(written.content);
      }
    } else {
      delete entity.definition;
      if (text(raw?.description) === oldDefinition) entity.description = '';
    }

    for (const kind of ['example', 'argument', 'process', 'exercise'] as const) {
      entity[ITEM_COLLECTIONS[kind]] = items.filter((item) => item.kind === kind).map((item) => {
        const node: Node = { ...item.raw, ...idOf(item.raw, item.id), ...writeFields(item.raw, item.fields, ITEM_FIELDS[kind]) };
        const stepSpecs = STEP_FIELDS[kind];
        if (stepSpecs) {
          const steps: Node[] = item.steps.map((step, at) => ({
            ...step.raw, ...idOf(step.raw, step.id), ...writeFields(step.raw, step.fields, stepSpecs), step_number: at + 1,
          }));
          if (kind === 'process') node.steps = steps;
          else {
            node.exercise_steps = steps;
            if (item.raw && 'solution_steps' in item.raw) node.solution_steps = steps.map((step) => text(step.action));
          }
        }
        if (kind === 'exercise') {
          const own = item.link ? processIds.get(item.link) : undefined;
          // A process of another concept cannot be chosen here; leave that link as it was stored.
          const foreign = !item.link && text(item.raw?.process_id) && !processIds.has(text(item.raw?.process_id));
          if (own) node.process_id = own;
          else if (!foreign) node.process_id = null;
        }
        return node;
      });
    }
    return entity;
  });

  const topics = list(base.topics).map(record).flatMap((topic) => {
    const included = draft.concepts.filter((concept) => concept.topic === text(topic.name)).map((concept) => concept.name.trim());
    return included.length > 0 ? [{ ...topic, concepts_included: included }] : [];
  });

  const idOfConcept = new Map(draft.concepts.map((concept) => [concept.id, text(idOf(concept.raw, concept.id).id) || concept.id]));
  const knowledge_relations = draft.relations.map((relation) => ({
    ...relation.raw, ...idOf(relation.raw, relation.id),
    source_id: idOfConcept.get(relation.from), target_id: idOfConcept.get(relation.to),
    kind: relation.type, description: relation.source,
  }));
  return { ...base, entities, topics, knowledge_relations };
}

/** What each claim said in the document, when the draft carries its claims. */
export function claimQuotes(source: Record<string, unknown> | undefined): Record<string, string> {
  const claims = Array.isArray(source?.claims) ? (source!.claims as unknown[]) : [];
  const quotes: Record<string, string> = {};
  for (const claim of claims) {
    const { claim_id: id, quote } = (claim ?? {}) as Record<string, unknown>;
    if (typeof id === 'string' && typeof quote === 'string' && quote) quotes[id] = quote;
  }
  return quotes;
}
