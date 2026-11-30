import type { ConceptMapping, CourseConceptOption } from '../schemas/question-bank.schema';

function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Reads the backend `concepts` array, keyed by canonical code (`conceptId`). */
export function normalizeConceptMappings(raw: unknown): ConceptMapping[] {
  if (!Array.isArray(raw)) return [];
  const byCode = new Map<string, ConceptMapping>();

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;
    const conceptId = readText(record.conceptId);
    if (!conceptId || byCode.has(conceptId)) continue;

    byCode.set(conceptId, {
      conceptId,
      name: readText(record.name) || conceptId,
      ...(typeof record.isPrimary === 'boolean' && { isPrimary: record.isPrimary }),
      ...((record.source === 'MANUAL' || record.source === 'AI') && { source: record.source }),
      ...(typeof record.confidence === 'number' && { confidence: record.confidence }),
    });
  }

  return [...byCode.values()];
}

/** Adds or removes a catalog concept, leaving the metadata of other mappings untouched. */
export function toggleConceptMapping(
  selected: ConceptMapping[],
  option: CourseConceptOption
): ConceptMapping[] {
  if (selected.some((item) => item.conceptId === option.canonicalCode)) {
    return selected.filter((item) => item.conceptId !== option.canonicalCode);
  }
  return [...selected, { conceptId: option.canonicalCode, name: option.label }];
}

/**
 * Update semantics of `PUT /questions/{id}`: an omitted `concepts` keeps the current mappings,
 * so the field is only sent when the user actually changed the selection.
 */
export function conceptsUpdateFields(
  isTouched: boolean,
  selected: ConceptMapping[]
): { concepts?: ConceptMapping[] } {
  return isTouched ? { concepts: selected } : {};
}

/**
 * Tags to persist for an AI draft: only codes that exist in the course catalog are kept
 * (the generator can invent placeholder ids). Falls back to the teacher's selection.
 */
export function resolveDraftConcepts(
  draftConcepts: ConceptMapping[],
  selected: ConceptMapping[],
  catalog: CourseConceptOption[]
): ConceptMapping[] {
  const labels = new Map(catalog.map((item) => [item.canonicalCode, item.label]));
  const known = draftConcepts
    .filter((item) => labels.has(item.conceptId))
    .map((item) => ({ ...item, name: labels.get(item.conceptId) ?? item.name }));
  return known.length > 0 ? known : selected;
}

/** Backend limit (`CONCEPT_LIMIT_EXCEEDED`). */
export const MAX_CONCEPTS_PER_QUESTION = 5;

/** An unset flag means primary (contract default). */
export function togglePrimaryConcept(selected: ConceptMapping[], conceptId: string): ConceptMapping[] {
  return selected.map((item) =>
    item.conceptId === conceptId ? { ...item, isPrimary: item.isPrimary === false } : item
  );
}
