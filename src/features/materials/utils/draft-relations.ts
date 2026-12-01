/**
 * Stored drafts link concepts by id (`source_id`, `target_id`, `kind`), while the editors work with
 * concept names (`source`, `target`, `relation_type`). These helpers convert at load and at save.
 */
import { RELATION_TYPES } from './draft-graph-crud';

export interface RelationView {
  source: string;
  target: string;
  kind: string;
}

type Item = Record<string, unknown>;

/** The validator accepts no other relation, and only between two concepts. */
export class UnsupportedRelationError extends Error {
  constructor(readonly relation: string) {
    super(`Unsupported draft relation: ${relation}`);
    this.name = 'UnsupportedRelationError';
  }
}

function record(value: unknown): Item {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Item) : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function key(name: unknown): string {
  return text(name).trim().toLowerCase();
}

export function relationView(relation: unknown, entities: unknown[]): RelationView {
  const edge = record(relation);
  const nameOf = (id: unknown, fallback: unknown) =>
    text(record(entities.find((entity) => id !== undefined && record(entity).id === id)).name) || text(fallback);
  return {
    source: nameOf(edge.source_id, edge.source),
    target: nameOf(edge.target_id, edge.target),
    kind: text(edge.relation_type) || text(edge.kind),
  };
}

/** Adds the names the editors need to relations that were stored by id. */
export function toEditorGraph(graph: Item): Item {
  if (!Array.isArray(graph.knowledge_relations)) return graph;
  const entities = Array.isArray(graph.entities) ? graph.entities : [];
  return {
    ...graph,
    knowledge_relations: graph.knowledge_relations.map((relation) => {
      const view = relationView(relation, entities);
      return { ...record(relation), source: view.source, target: view.target, relation_type: view.kind };
    }),
  };
}

function randomId(): string {
  // `randomUUID` is missing when the app is opened over plain HTTP from another machine.
  return (
    globalThis.crypto?.randomUUID?.() ??
    'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16))
  );
}

/**
 * Turns editor relations back into the stored shape. New concepts and relations get their own id, so the
 * server never derives one from a position that another item may already own.
 * @throws UnsupportedRelationError rather than dropping a relation the server would reject.
 */
export function toStoredGraph(graph: Item, newId: () => string = randomId): Item {
  if (!Array.isArray(graph.knowledge_relations) || graph.knowledge_relations.length === 0) return graph;
  const entities = (Array.isArray(graph.entities) ? graph.entities : []).map((entity) => ({ ...record(entity) }));
  const find = (id: unknown, name: unknown) =>
    // The id survives a rename; the name is all a newly added relation has.
    entities.find((entity) => id !== undefined && entity.id === id) ??
    (key(name) ? entities.find((entity) => key(entity.name) === key(name)) : undefined);
  const seen = new Set<string>();
  const relations: Item[] = [];

  for (const relation of graph.knowledge_relations) {
    const { source, target, relation_type: relationType, ...edge } = record(relation);
    const from = find(edge.source_id, source);
    const to = find(edge.target_id, target);
    const kind = (text(relationType) || text(edge.kind)).toUpperCase();
    if (!from || !to || from === to || !(RELATION_TYPES as readonly string[]).includes(kind)) {
      throw new UnsupportedRelationError(
        `${text(from?.name) || text(source)} → ${text(to?.name) || text(target)} (${kind})`
      );
    }
    from.id ??= newId();
    to.id ??= newId();
    const identity = `${from.id}|${to.id}|${kind}`;
    if (seen.has(identity)) continue;
    seen.add(identity);
    relations.push({
      ...edge,
      id: text(edge.id) || newId(),
      source_id: from.id,
      target_id: to.id,
      kind,
      description: text(edge.description),
    });
  }

  return { ...graph, entities, knowledge_relations: relations };
}
