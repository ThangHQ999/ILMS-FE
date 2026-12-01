'use client';

import { useQuery } from '@tanstack/react-query';
import {
  getCourseConceptCatalog,
  type CourseConceptOption,
} from '@/lib/course-concepts';

export const courseConceptCatalogKeys = {
  all: ['course-concept-catalog'] as const,
  detail: (courseId: string, classId: string) =>
    [...courseConceptCatalogKeys.all, courseId, classId] as const,
};

function scopeId(value?: string): string {
  return value && value !== 'ALL' ? value : '';
}

export function useCourseConceptCatalog(courseId?: string, classId?: string) {
  const course = scopeId(courseId);
  const scope = scopeId(classId);

  return useQuery<CourseConceptOption[]>({
    queryKey: courseConceptCatalogKeys.detail(course, scope),
    queryFn: () => getCourseConceptCatalog(course, scope || undefined),
    enabled: Boolean(course),
    staleTime: 60_000,
  });
}
