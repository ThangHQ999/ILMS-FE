import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

export const conceptStudySchema = z.object({
  courseId: z.string().nullable(),
  courseName: z.string().nullable(),
  lessonId: z.string().nullable(),
  lessonTitle: z.string().nullable(),
});

export type ConceptStudy = z.infer<typeof conceptStudySchema>;

/** The lesson to study a concept with, in any course the user may open; every field is null when none. */
export async function getConceptStudy(conceptCode: string): Promise<ConceptStudy> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/concept-lesson', { params: { conceptCode } });
  return conceptStudySchema.parse(data.data);
}
