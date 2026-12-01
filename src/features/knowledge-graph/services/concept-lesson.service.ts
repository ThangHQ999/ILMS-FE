import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

export const conceptLessonSchema = z.object({
  lessonId: z.string().nullish().transform((value) => value ?? null),
  lessonTitle: z.string().nullish().transform((value) => value ?? null),
  total: z.number().int(),
  completed: z.number().int(),
});

export type ConceptLesson = z.infer<typeof conceptLessonSchema>;

/** The lesson to study a concept with: the first unfinished one, or the last when all are done. */
export async function getConceptLesson(courseId: string, conceptCode: string): Promise<ConceptLesson> {
  const { data } = await api.get<ApiResponse<unknown>>(`/courses/${courseId}/concept-lesson`, {
    params: { conceptCode },
  });
  return conceptLessonSchema.parse(data.data);
}
