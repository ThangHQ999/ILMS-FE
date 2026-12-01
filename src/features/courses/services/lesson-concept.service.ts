import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

export const lessonConceptsSchema = z.object({
  lessonId: z.string(),
  courseId: z.string(),
  canEdit: z.boolean(),
  concepts: z.array(
    z.object({
      code: z.string(),
      /** Absent when the concept is no longer in the course graph. */
      label: z.string().nullish().transform((value) => value ?? null),
    }),
  ),
});

export type LessonConcepts = z.infer<typeof lessonConceptsSchema>;

const catalogSchema = z.object({
  concepts: z.array(z.object({ canonicalCode: z.string(), label: z.string() })),
});

export async function getLessonConcepts(lessonId: string): Promise<LessonConcepts> {
  const { data } = await api.get<ApiResponse<unknown>>(`/lessons/${lessonId}/concepts`);
  return lessonConceptsSchema.parse(data.data);
}

export async function saveLessonConcepts(lessonId: string, conceptCodes: string[]): Promise<LessonConcepts> {
  const { data } = await api.put<ApiResponse<unknown>>(`/lessons/${lessonId}/concepts`, { conceptCodes });
  return lessonConceptsSchema.parse(data.data);
}

/** The concepts of the course graph that a lesson can be linked to. */
export async function getCourseConcepts(courseId: string): Promise<{ code: string; label: string }[]> {
  const { data } = await api.get<ApiResponse<unknown>>(`/courses/${courseId}/assessment-concepts`);
  return catalogSchema.parse(data.data).concepts.map((item) => ({ code: item.canonicalCode, label: item.label }));
}
