import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import {
  conceptCoverageSchema,
  conceptResyncSchema,
  type ConceptCoverage,
  type ConceptResync,
} from '../schemas/coverage.schema';

export interface CoverageScope {
  classId: string;
  courseId: string;
  /** Quiz id, or an exam / assessment id. */
  quizId: string;
}

/** GET /api/v1/classes/{classId}/concept-coverage */
export async function getConceptCoverage({ classId, courseId, quizId }: CoverageScope): Promise<ConceptCoverage> {
  const { data } = await api.get<ApiResponse<unknown>>(`/classes/${classId}/concept-coverage`, {
    params: { courseId, quizId },
  });
  return conceptCoverageSchema.parse(data.data);
}

/** POST /api/v1/classes/{classId}/assessments/{id}/concept-tags/resync */
export async function resyncConceptTags(classId: string, assessmentId: string): Promise<ConceptResync> {
  const { data } = await api.post<ApiResponse<unknown>>(
    `/classes/${classId}/assessments/${assessmentId}/concept-tags/resync`
  );
  return conceptResyncSchema.parse(data.data);
}

const mappingRowSchema = z.object({
  id: z.string(),
  conceptId: z.string(),
  reviewedAt: z.string().nullish(),
});
export type ConceptMappingRow = z.infer<typeof mappingRowSchema>;

/**
 * Mapping rows of one question. `ConceptMappingDTO` on the question has neither the row id needed to
 * confirm a mapping nor its review stamp.
 */
export async function getConceptMappingRows(questionId: string): Promise<ConceptMappingRow[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/question-concepts', { params: { questionId } });
  return z.array(mappingRowSchema).parse(data.data);
}

/** POST /api/v1/question-concepts/{id}/confirm */
export async function confirmConceptMapping(questionId: string, conceptId: string): Promise<void> {
  const row = (await getConceptMappingRows(questionId)).find((item) => item.conceptId === conceptId);
  if (!row) throw new Error('Concept mapping no longer exists');
  await api.post(`/question-concepts/${row.id}/confirm`);
}
