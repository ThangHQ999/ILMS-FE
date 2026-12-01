import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

export const courseConceptOptionSchema = z.object({
  canonicalCode: z.string(),
  label: z.string(),
});
export type CourseConceptOption = z.infer<typeof courseConceptOptionSchema>;

export const courseConceptCatalogSchema = z.object({
  courseId: z.string().nullish(),
  concepts: z.array(courseConceptOptionSchema),
});
export type CourseConceptCatalog = z.infer<typeof courseConceptCatalogSchema>;

/**
 * Fetches the authoritative concept catalog for a course
 * (`GET /api/v1/courses/{courseId}/assessment-concepts`).
 */
export async function getCourseConceptCatalog(
  courseId: string,
  classId?: string,
): Promise<CourseConceptOption[]> {
  const { data } = await api.get<ApiResponse<unknown>>(
    `/courses/${courseId}/assessment-concepts`,
    { params: classId ? { classId } : {} },
  );
  return courseConceptCatalogSchema.parse(data.data).concepts;
}

/** Normalizes Vietnamese/Latin text for accent-insensitive search matching. */
export function normalizeConceptSearch(text: string): string {
  return text
    .trim()
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Filters course concepts by accent-insensitive label or canonicalCode match,
 * excluding already assigned codes and ranking prefix matches first.
 */
export function filterCourseConcepts(
  options: readonly CourseConceptOption[],
  query: string,
  excludedCodes?: ReadonlySet<string>,
): CourseConceptOption[] {
  const remaining = excludedCodes?.size
    ? options.filter(
        (item) =>
          !excludedCodes.has(item.canonicalCode) &&
          !excludedCodes.has(item.canonicalCode.toLowerCase()),
      )
    : [...options];

  const needle = normalizeConceptSearch(query);
  if (!needle) {
    return remaining;
  }

  const prefixMatches: CourseConceptOption[] = [];
  const otherMatches: CourseConceptOption[] = [];

  for (const item of remaining) {
    const normCode = normalizeConceptSearch(item.canonicalCode);
    const normLabel = normalizeConceptSearch(item.label);
    if (!normCode.includes(needle) && !normLabel.includes(needle)) {
      continue;
    }
    if (normCode.startsWith(needle) || normLabel.startsWith(needle)) {
      prefixMatches.push(item);
    } else {
      otherMatches.push(item);
    }
  }

  return [...prefixMatches, ...otherMatches];
}
