'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCourseConceptCatalog } from '../services/concept-catalog.service';
import type { ConceptMapping } from '../schemas/question-bank.schema';

export const conceptCatalogKeys = {
  all: ['course-concept-catalog'] as const,
  detail: (courseId: string, classId: string) =>
    [...conceptCatalogKeys.all, courseId, classId] as const,
};

/** `''` and the `'ALL'` filter sentinel both mean "no scope". */
function scopeId(value?: string): string {
  return value && value !== 'ALL' ? value : '';
}

export function useCourseConceptCatalog(courseId?: string, classId?: string) {
  const course = scopeId(courseId);
  const scope = scopeId(classId);
  return useQuery({
    queryKey: conceptCatalogKeys.detail(course, scope),
    queryFn: () => getCourseConceptCatalog(course, scope || undefined),
    enabled: Boolean(course),
    staleTime: 60_000,
  });
}

/** Concept selection that empties itself when the course changes: codes belong to one course. */
export function useCourseScopedConcepts(courseId: string) {
  const [state, setState] = useState<{ courseId: string; concepts: ConceptMapping[] }>({
    courseId,
    concepts: [],
  });
  const selected = state.courseId === courseId ? state.concepts : [];
  const setSelected = (concepts: ConceptMapping[]) => setState({ courseId, concepts });
  return [selected, setSelected] as const;
}
