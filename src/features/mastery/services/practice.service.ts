import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import {
  practiceCreatedSchema,
  practiceHistorySchema,
  practiceResultSchema,
  practiceSessionSchema,
  recommendationsSchema,
  type PracticeCreated,
  type PracticeHistory,
  type PracticeStatus,
  type PracticeMode,
  type PracticeResult,
  type PracticeSession,
  type Recommendations,
} from '../schemas/mastery.schema';

export interface CreatePracticeInput {
  classId: string;
  courseId: string;
  mode: PracticeMode;
  conceptIds?: string[];
  sourceAttemptId?: string;
  size?: number;
  clientRequestId: string;
}

export interface PracticeAnswerInput {
  questionId: string;
  selectedOptionId: string | null;
}

const sessionPath = (sessionId: string) => `/me/practice-sessions/${encodeURIComponent(sessionId)}`;

/** GET /api/v1/me/review-recommendations */
export async function getRecommendations(
  classId: string,
  courseId: string,
  limit = 10
): Promise<Recommendations> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/review-recommendations', {
    params: { classId, courseId, limit },
  });
  return recommendationsSchema.parse(data.data);
}

/** POST /api/v1/me/practice-sessions */
export async function createPracticeSession(input: CreatePracticeInput): Promise<PracticeCreated> {
  const { data } = await api.post<ApiResponse<unknown>>('/me/practice-sessions', input);
  return practiceCreatedSchema.parse(data.data);
}

/** GET /api/v1/me/practice-sessions/{id} */
export async function getPracticeSession(sessionId: string): Promise<PracticeSession> {
  const { data } = await api.get<ApiResponse<unknown>>(sessionPath(sessionId));
  return practiceSessionSchema.parse(data.data);
}

/** POST /api/v1/me/practice-sessions/{id}/submit */
export async function submitPracticeSession(
  sessionId: string,
  answers: PracticeAnswerInput[]
): Promise<PracticeResult> {
  const { data } = await api.post<ApiResponse<unknown>>(`${sessionPath(sessionId)}/submit`, {
    answers,
  });
  return practiceResultSchema.parse(data.data);
}

/** POST /api/v1/me/practice-sessions/{id}/abandon */
export async function abandonPracticeSession(sessionId: string): Promise<void> {
  await api.post(`${sessionPath(sessionId)}/abandon`);
}

export interface PracticeHistoryQuery {
  classId: string;
  courseId: string;
  status: PracticeStatus | null;
  /** Zero-based. */
  page: number;
  size: number;
}

/** GET /api/v1/me/practice-sessions */
export async function getPracticeHistory({ status, ...params }: PracticeHistoryQuery): Promise<PracticeHistory> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/practice-sessions', {
    params: { ...params, ...(status && { status }) },
  });
  return practiceHistorySchema.parse(data.data);
}
