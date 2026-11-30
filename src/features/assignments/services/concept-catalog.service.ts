import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import {
  courseConceptCatalogSchema,
  type CourseConceptOption,
} from '../schemas/question-bank.schema';

/**
 * GET /api/v1/courses/{courseId}/assessment-concepts
 * `classId` is optional: without it the backend checks the permission at course level.
 */
export async function getCourseConceptCatalog(
  courseId: string,
  classId?: string
): Promise<CourseConceptOption[]> {
  const { data } = await api.get<ApiResponse<unknown>>(
    `/courses/${courseId}/assessment-concepts`,
    { params: classId ? { classId } : {} }
  );
  return courseConceptCatalogSchema.parse(data.data).concepts;
}
