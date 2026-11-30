/**
 * Data behind the exam room monitor. The backend has no camera, tab or IP monitoring, so the page shows
 * only what is actually recorded: quiz attempts. Errors are thrown, never replaced by sample data.
 */
import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

const pageSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({ items: z.array(item), totalElements: z.number().optional() });

const classSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  title: z.string().nullish(),
  teachingRole: z.string().nullish(),
  status: z.string().nullish(),
});

export const proctoringAttemptSchema = z.object({
  attemptId: z.string(),
  studentName: z.string().nullish(),
  studentEmail: z.string().nullish(),
  attemptNumber: z.number().nullish(),
  status: z.enum(['IN_PROGRESS', 'SUBMITTED', 'EXPIRED', 'WAITING_FOR_RESULTS']),
  score: z.number().nullish(),
  maxScore: z.number().nullish(),
  startTime: z.string().nullish(),
  submittedAt: z.string().nullish(),
  expiresAt: z.string().nullish(),
});

export type ProctoringAttempt = z.infer<typeof proctoringAttemptSchema>;

export interface ProctoringClass {
  id: string;
  name: string;
}

export interface ProctoringAttempts {
  items: ProctoringAttempt[];
  total: number;
}

/** Only classes the signed-in user runs: for a student the attempts API returns just their own. */
export async function getProctoringClasses(): Promise<ProctoringClass[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/classes', { params: { page: 0, size: 100 } });
  return pageSchema(classSchema)
    .parse(data.data)
    .items.filter((item) => item.teachingRole === 'OWNER' || item.teachingRole === 'TEACHER')
    .filter((item) => item.status?.toUpperCase() !== 'ARCHIVED')
    .map((item) => ({ id: item.id, name: item.title || item.name || item.id }));
}

export async function getProctoringAttempts(quizId: string): Promise<ProctoringAttempts> {
  const { data } = await api.get<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(quizId)}/attempts`, {
    params: { page: 0, size: 100 },
  });
  const page = z.object({ attempts: pageSchema(proctoringAttemptSchema) }).parse(data.data).attempts;
  return { items: page.items, total: page.totalElements ?? page.items.length };
}
