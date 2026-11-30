import { z } from 'zod';
import { api } from '@/lib/axios';
import { ApiError, ApiResponse, PaginatedResponse } from '@/types/common';
import {
  quizResponseSchema,
  quizPlayResponseSchema,
  quizAnalyticsSchema,
  type QuizRequestDTO,
  type QuizResponseDTO,
  type AddQuizQuestionRequestDTO,
  type BatchQuizQuestionRequestDTO,
  type QuizGenerateAiRequestDTO,
  type QuizPlayResponseDTO,
  type QuizAttemptResponseDTO,
  type QuizSubmitRequestDTO,
  type QuizAttemptResultDTO,
  type QuestionRequestDTO,
  type QuestionResponseDTO,
  type ExamRequestDTO,
  type ExamResponseDTO,
  type ProctorSessionDTO,
  type ProctorViolationEventDTO,
  type QuizComplaintDTO,
  type ResolveComplaintRequestDTO,
  type QuizAnalyticsDTO,
  type QuizItem,
  type QuizStatsSummary,
} from '../schemas/quiz.schema';

// ============================================================================
// LOCAL STORAGE PERSISTENCE HELPERS
// ============================================================================

const LOCAL_STORAGE_KEY = 'ilms_user_created_quizzes';

export function getLocalQuizzes(): QuizItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalQuiz(quiz: QuizItem): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalQuizzes();
    const updated = [quiz, ...current.filter((q) => q.id !== quiz.id)];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function deleteLocalQuiz(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalQuizzes();
    const updated = current.filter((q) => q.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function getLocalQuiz(id: string): QuizItem | undefined {
  return getLocalQuizzes().find((q) => q.id === id);
}

export interface QuizLifecycleInfo {
  status: 'live' | 'upcoming' | 'completed' | 'complaints' | 'draft';
  badgeLabel: string;
  badgeType: 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'gray' | 'emerald';
  formattedTimeText?: string;
  remainingSeconds?: number;
  progressPercent?: number;
}

/**
 * So sánh ngày bắt đầu, ngày kết thúc và trạng thái để tự động xác định vòng đời bài quiz:
 * - DRAFT: Bản nháp riêng tư
 * - COMPLAINTS: Đang có khiếu nại của sinh viên cần xử lý
 * - UPCOMING: now < startTime (Sắp diễn ra • Bắt đầu sau X)
 * - LIVE: startTime <= now <= endTime (Đang trực tuyến • Live)
 * - COMPLETED: now > endTime (Đã hoàn thành)
 */
export function determineQuizLifecycle(quiz: {
  status?: string;
  type?: string;
  startTime?: string;
  endTime?: string;
  complaintCount?: number;
}): QuizLifecycleInfo {
  const isDraftStatus =
    quiz.status?.toUpperCase() === 'DRAFT' ||
    quiz.type === 'draft' ||
    quiz.status === 'draft';

  if (isDraftStatus) {
    return {
      status: 'draft',
      badgeLabel: 'Bản nháp',
      badgeType: 'purple',
      formattedTimeText: 'Đang ở chế độ nháp riêng tư',
    };
  }

  if (quiz.complaintCount && quiz.complaintCount > 0) {
    return {
      status: 'complaints',
      badgeLabel: `Có ${quiz.complaintCount} khiếu nại cần xử lý`,
      badgeType: 'red',
      formattedTimeText: 'Cần xử lý < 24h',
    };
  }

  const now = Date.now();
  const start = quiz.startTime ? new Date(quiz.startTime).getTime() : now;
  const end = quiz.endTime ? new Date(quiz.endTime).getTime() : now + 3600000;

  // 1. Sắp diễn ra (Upcoming)
  if (now < start) {
    const diffMs = start - now;
    const diffMins = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMs / 3600000);
    const diffDays = Math.round(diffMs / 86400000);

    let timeText = '';
    if (diffMins < 60) {
      timeText = `Bắt đầu sau ${Math.max(1, diffMins)} phút`;
    } else if (diffHours < 24) {
      timeText = `Bắt đầu sau ${diffHours} giờ`;
    } else {
      timeText = `Bắt đầu sau ${diffDays} ngày`;
    }

    return {
      status: 'upcoming',
      badgeLabel: `Sắp diễn ra • ${timeText}`,
      badgeType: 'blue',
      formattedTimeText: timeText,
    };
  }

  // 2. Đang trực tuyến (Live)
  if (now >= start && now <= end) {
    const remainingSecs = Math.max(0, Math.floor((end - now) / 1000));
    const mins = Math.floor(remainingSecs / 60);
    const secs = remainingSecs % 60;
    const formatted = `Còn ${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    const totalDurationMs = Math.max(1, end - start);
    const elapsedMs = Math.min(totalDurationMs, now - start);
    const progressPercent = Math.min(100, Math.max(10, Math.round((elapsedMs / totalDurationMs) * 100)));

    return {
      status: 'live',
      badgeLabel: 'Đang trực tuyến • Live',
      badgeType: 'red',
      formattedTimeText: formatted,
      remainingSeconds: remainingSecs,
      progressPercent,
    };
  }

  // 3. Đã hoàn thành (Completed)
  return {
    status: 'completed',
    badgeLabel: 'Đã hoàn thành',
    badgeType: 'emerald',
    formattedTimeText: 'Đã hoàn thành',
  };
}

// ============================================================================
// SECTION 10: QUIZ SERVICE IMPLEMENTATION (docs/api-spec.md Section 10)
// ============================================================================

export interface QuizQueryParams {
  classId?: string;
  status?: string;
  page?: number;
  size?: number;
}

/**
 * 10.1 GET /api/v1/quizzes
 * Lấy danh sách bài kiểm tra trắc nghiệm cho lớp học
 */
const serverQuizQuestionSchema = z.object({
  id: z.string(),
  bankQuestionId: z.string().nullish(),
  questionText: z.string(),
  questionType: z.string().nullish(),
  score: z.number().optional(),
  orderIndex: z.number().optional(),
  explanation: z.string().nullish(),
  options: z.array(z.object({
    id: z.string(),
    optionText: z.string(),
    isCorrect: z.boolean().optional(),
  })).nullish(),
});

const serverQuizSchema = quizResponseSchema.omit({questions: true}).extend({
  startTime: z.string().nullish(),
  endTime: z.string().nullish(),
  shuffleAnswers: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  questions: z.array(serverQuizQuestionSchema).nullish(),
});

function readQuiz(value: unknown): QuizResponseDTO {
  const quiz = serverQuizSchema.parse(value);
  return quizResponseSchema.parse({
    ...quiz,
    status: quiz.isPublished === false ? 'DRAFT' : quiz.status,
    startTime: quiz.startTime ?? '',
    endTime: quiz.endTime ?? '',
    shuffleAnswers: quiz.shuffleAnswers ?? quiz.shuffleOptions ?? false,
    questions: quiz.questions?.map((question) => ({
      id: question.id,
      bankQuestionId: question.bankQuestionId,
      orderIndex: question.orderIndex,
      point: question.score,
      content: question.questionText,
      questionType: question.questionType ?? 'SINGLE_CHOICE',
      difficultyLevel: 'MEDIUM',
      explanation: question.explanation,
      answers: question.options?.map((option) => ({
        id: option.id, content: option.optionText, isCorrect: option.isCorrect,
      })),
    })),
  });
}

export async function getQuizzes(params: QuizQueryParams = {}): Promise<QuizItem[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/quizzes', {
    params: { classId: params.classId, status: params.status, page: params.page ?? 0, size: params.size ?? 20 },
  });
  const page = z.union([z.object({ items: z.array(z.unknown()) }), z.array(z.unknown())]).parse(data.data);
  return (Array.isArray(page) ? page : page.items).map((item) => {
    const quiz = readQuiz(item);
    const lifecycle = determineQuizLifecycle({ status: quiz.status, startTime: quiz.startTime, endTime: quiz.endTime });
    return {
      id: quiz.id,
      classId: quiz.classId,
      courseId: quiz.courseId,
      assessmentId: quiz.assessmentId,
      code: `QUIZ-${quiz.id.slice(0, 6).toUpperCase()}`,
      className: '',
      title: quiz.title,
      type: lifecycle.status === 'draft' ? 'draft' : 'quiz',
      status: lifecycle.status,
      badgeLabel: lifecycle.badgeLabel,
      badgeType: lifecycle.badgeType,
      durationMinutes: quiz.durationMinutes,
      questionCount: quiz.totalQuestions ?? 0,
      attemptsInfo: String(quiz.maxAttempts),
      securityInfo: '',
      remainingTime: lifecycle.formattedTimeText,
      maxScore: quiz.maxScore ?? quiz.totalPoints,
      startTime: quiz.startTime,
      endTime: quiz.endTime,
    };
  });
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (val?: string | null): boolean => {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
};

/**
 * 10.1 GET /api/v1/quizzes/{id}
 * Chi tiết cấu hình bài quiz
 */
export async function getQuizById(id: string): Promise<QuizResponseDTO> {
  const { data } = await api.get<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(id)}`);
  return readQuiz(data.data);
}

/**
 * 10.1 POST /api/v1/quizzes
 * Tạo bài kiểm tra trắc nghiệm mới
 */
export async function createQuiz(payload: QuizRequestDTO): Promise<QuizResponseDTO> {
  const { data } = await api.post<ApiResponse<unknown>>('/quizzes', payload);
  return readQuiz(data.data);
}

/**
 * 10.1 PUT /api/v1/quizzes/{id}
 * Cập nhật cấu hình bài kiểm tra
 */
export async function updateQuiz(id: string, payload: QuizRequestDTO): Promise<QuizResponseDTO> {
  const { data } = await api.put<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(id)}`, payload);
  return readQuiz(data.data);
}

export async function deleteQuiz(id: string): Promise<void> {
  await api.delete(`/quizzes/${encodeURIComponent(id)}`);
}

/**
 * 10.1 PATCH /api/v1/quizzes/{id}/publish
 * Công bố đề thi cho sinh viên
 */
export async function publishQuiz(id: string): Promise<void> {
  const { data } = await api.patch<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(id)}/publish`);
  const result = z.object({ id: z.string(), isPublished: z.boolean() }).parse(data.data);
  if (result.id !== id || !result.isPublished) throw new Error('Quiz publication was not confirmed');
}

export async function unpublishQuiz(id: string): Promise<void> {
  await api.patch(`/quizzes/${encodeURIComponent(id)}/unpublish`);
}

/**
 * 10.1 POST /api/v1/quizzes/{id}/questions
 * Thêm câu hỏi vào đề thi
 */
export async function addQuestionToQuiz(
  quizId: string,
  payload: AddQuizQuestionRequestDTO,
): Promise<void> {
  await api.post(`/quizzes/${encodeURIComponent(quizId)}/questions`, payload);
}

export async function addQuestionsBatchToQuiz(
  quizId: string,
  payload: BatchQuizQuestionRequestDTO,
): Promise<void> {
  await api.post(`/quizzes/${encodeURIComponent(quizId)}/questions/batch`, payload);
}

export async function replaceQuizQuestions(
  quizId: string,
  questions: Omit<AddQuizQuestionRequestDTO, 'orderIndex' | 'point'>[],
): Promise<void> {
  const { data } = await api.put<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(quizId)}/questions`, questions);
  const saved = z.array(serverQuizQuestionSchema).parse(data.data);
  if (saved.length !== questions.length) throw new Error('Quiz questions were not saved');
}

export async function removeQuestionFromQuiz(quizId: string, questionId: string): Promise<void> {
  await api.delete(`/quizzes/${encodeURIComponent(quizId)}/questions/${encodeURIComponent(questionId)}`);
}

export async function generateQuizByAi(payload: QuizGenerateAiRequestDTO): Promise<QuizResponseDTO> {
  // No sample fallback: a failed generation must reach the caller as a failure.
  const { data } = await api.post<ApiResponse<QuizResponseDTO>>('/quizzes/generate-ai', payload);
  return data.data;
}

/**
 * 10.1 POST /api/v1/quizzes/import
 * Nhập đề thi từ file Excel (.xlsx) hoặc Moodle XML
 */
export async function importQuizFile(file: File, classId: string): Promise<QuizResponseDTO> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('classId', classId);

  const { data } = await api.post<ApiResponse<QuizResponseDTO>>('/quizzes/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

/**
 * 10.1 POST /api/v1/quizzes/{id}/generate-variants
 * Sinh các mã đề hoán vị 100% (101, 102, 103, 104)
 */
export async function generateQuizVariants(quizId: string, count: number = 4): Promise<QuizResponseDTO[]> {
  const { data } = await api.post<ApiResponse<QuizResponseDTO[]>>(
    `/quizzes/${quizId}/generate-variants`,
    null,
    { params: { count } }
  );
  return data.data;
}

export interface QuizPaperExportData {
  quizId: string;
  title: string;
  durationMinutes: number;
  totalQuestions: number;
  questions: Array<{
    orderIndex: number;
    questionText: string;
    score: number;
    options: Array<{ label: string; text: string }>;
  }>;
  answerKey: Record<number, string>;
}

/**
 * 10.1 GET /api/v1/quizzes/{id}/export/paper
 * Xuất bản in đề thi giấy và bảng đáp án cho giám thị
 */
export async function exportQuizPaper(quizId: string): Promise<QuizPaperExportData> {
  const { data } = await api.get<ApiResponse<QuizPaperExportData>>(`/quizzes/${quizId}/export/paper`);
  return data.data;
}

/**
 * 10.2 GET /api/v1/quizzes/{id}/play
 * Lấy đề thi thực tế (bảo mật: không lộ đáp án đúng)
 */
export async function getQuizPlay(id: string): Promise<QuizPlayResponseDTO> {
  const { data } = await api.get<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(id)}/play`);
  const quiz = z.object({
    quizId: z.string(),
    title: z.string(),
    timeLimitMinutes: z.number(),
    questions: z.array(z.object({
      id: z.string(),
      content: z.string(),
      questionType: z.string(),
      options: z.array(z.object({ id: z.string(), content: z.string() })),
    })),
  }).parse(data.data);
  return quizPlayResponseSchema.parse({
    id: quiz.quizId,
    title: quiz.title,
    durationMinutes: quiz.timeLimitMinutes,
    questions: quiz.questions.map((question, index) => ({
      ...question, orderIndex: index + 1, answers: question.options,
    })),
  });
}

export async function startQuizAttempt(id: string): Promise<QuizAttemptResponseDTO> {
  const { data } = await api.post<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(id)}/attempts`);
  const attempt = z.object({ attemptId: z.string(), startTime: z.string().optional(), remainingSeconds: z.number().optional() }).parse(data.data);
  return { id: attempt.attemptId, quizId: id, status: 'IN_PROGRESS', startTime: attempt.startTime, remainingSeconds: attempt.remainingSeconds };
}

function readQuizResult(quizId: string, value: unknown): QuizAttemptResultDTO {
  const result = z.object({
    attemptId: z.string(),
    score: z.number(),
    maxScore: z.number().optional(),
    passed: z.boolean().optional(),
    correctAnswersCount: z.number(),
    totalQuestions: z.number(),
    submittedAt: z.string(),
  }).parse(value);
  return {
    ...result, quizId, maxScore: result.maxScore ?? 10, passed: result.passed ?? result.score >= 5,
    correctCount: result.correctAnswersCount, questionResults: [],
  };
}

export async function submitQuizAttempt(
  quizId: string,
  attemptId: string,
  payload: QuizSubmitRequestDTO,
): Promise<QuizAttemptResultDTO> {
  const { data } = await api.post<ApiResponse<unknown>>(
    `/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}/submit`, payload,
  );
  return readQuizResult(quizId, data.data);
}

export async function getQuizResult(quizId: string, attemptId: string): Promise<QuizAttemptResultDTO> {
  const { data } = await api.get<ApiResponse<unknown>>(
    `/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}/result`,
  );
  return readQuizResult(quizId, data.data);
}

// ============================================================================
// SECTION 10.3: PROCTORING & MONITORING (docs/api-spec.md Section 10.3)
// ============================================================================

export async function getProctorSessions(quizId: string): Promise<ProctorSessionDTO[]> {
  const { data } = await api.get<ApiResponse<ProctorSessionDTO[]>>(`/quizzes/${quizId}/proctor/sessions`);
  return data.data;
}

export async function logProctorEvent(
  quizId: string,
  payload: ProctorViolationEventDTO
): Promise<void> {
  await api.post<ApiResponse<void>>(`/quizzes/${quizId}/proctor/events`, payload);
}

// ============================================================================
// SECTION 10.4: COMPLAINTS & REGRADING (docs/api-spec.md Section 10.4)
// ============================================================================

export async function getQuizComplaints(quizId: string): Promise<QuizComplaintDTO[]> {
  const { data } = await api.get<ApiResponse<QuizComplaintDTO[]>>(`/quizzes/${quizId}/complaints`);
  return data.data;
}

export async function resolveComplaint(
  complaintId: string,
  payload: ResolveComplaintRequestDTO
): Promise<void> {
  await api.post<ApiResponse<void>>(`/quizzes/complaints/${complaintId}/resolve`, payload);
}

// ============================================================================
// SECTION 10.5: ANALYTICS & BLOOM (docs/api-spec.md Section 10.5)
// ============================================================================

export async function getQuizAnalytics(quizId: string, classId?: string): Promise<QuizAnalyticsDTO> {
  const { data } = await api.get<ApiResponse<unknown>>(`/quizzes/${encodeURIComponent(quizId)}/analytics`, {
    params: { classId },
  });
  const analytics = quizAnalyticsSchema.parse(data.data);
  if (analytics.quizId.toLowerCase() !== quizId.toLowerCase()) {
    throw new ApiError('Quiz analytics scope mismatch', 404);
  }

  if (!analytics.context) {
    // The original analytics response included hard-coded Bloom and discrimination figures.
    if (analytics.discriminationIndex != null || Object.keys(analytics.bloomDistribution ?? {}).length > 0) {
      throw new ApiError('Unsupported quiz analytics response', 409);
    }
    const quiz = await getQuizById(quizId);
    const opensAt = quiz.startTime ? withQuizTimeZone(quiz.startTime) : null;
    const closesAt = quiz.endTime ? withQuizTimeZone(quiz.endTime) : null;
    const now = Date.now();
    const maxScore = quiz.maxScore ?? 10;
    const isPublished = quiz.isPublished ?? (quiz.status !== 'DRAFT');
    let state: NonNullable<QuizAnalyticsDTO['context']>['state'] = 'OPEN';
    if (!isPublished) state = 'DRAFT';
    else if (opensAt && Date.parse(opensAt) > now) state = 'UPCOMING';
    else if (closesAt && Date.parse(closesAt) <= now) state = 'CLOSED';
    analytics.context = {
      classId: quiz.classId,
      courseId: quiz.courseId,
      title: quiz.title,
      state,
      maxScore,
      passingScore: quiz.passingScore >= 0 && quiz.passingScore <= maxScore ? quiz.passingScore : null,
      questionCount: quiz.totalQuestions ?? quiz.questions?.length,
      opensAt,
      closesAt,
    };
  }
  if (classId && analytics.context.classId?.toLowerCase() !== classId.toLowerCase()) {
    throw new ApiError('Quiz class scope mismatch', 404);
  }
  return analytics;
}

function withQuizTimeZone(value: string) {
  return /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}+07:00`;
}

// ============================================================================
// SECTION 9.2: QUESTION BANK SERVICE (docs/api-spec.md Section 9.2)
// ============================================================================

export interface QuestionBankQueryParams {
  search?: string;
  difficultyLevel?: 'EASY' | 'MEDIUM' | 'HARD';
  conceptId?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export async function searchQuestionBank(
  params: QuestionBankQueryParams = {}
): Promise<QuestionResponseDTO[]> {
  const { data } = await api.get<ApiResponse<PaginatedResponse<QuestionResponseDTO>>>('/questions', {
    params: {
      search: params.search || '',
      difficultyLevel: params.difficultyLevel,
      conceptId: params.conceptId,
      page: params.page ?? 1,
      size: params.size ?? 20,
      sort: params.sort || 'createdAt,desc',
    },
  });
  return data.data.items.map(withAnswers);
}

export async function getQuestionById(id: string): Promise<QuestionResponseDTO> {
  const { data } = await api.get<ApiResponse<QuestionResponseDTO>>(`/questions/${id}`);
  return withAnswers(data.data);
}

/** Builds `answers` from the A–D columns; a question without options keeps an empty list. */
function withAnswers(question: any): QuestionResponseDTO {
  if (Array.isArray(question.answers) && question.answers.length > 0) return question;
  const correct = String(question.correctAnswer || '').toUpperCase();
  const answers = ['A', 'B', 'C', 'D']
    .filter((letter) => question[`option${letter}`])
    .map((letter) => ({
      id: `${question.id}-${letter.toLowerCase()}`,
      content: question[`option${letter}`],
      isCorrect: correct === letter,
    }));
  return { ...question, answers };
}

export async function createQuestion(payload: QuestionRequestDTO): Promise<QuestionResponseDTO> {
  const { data } = await api.post<ApiResponse<QuestionResponseDTO>>('/questions', payload);
  if (!data.data?.id) throw new Error('Question creation was not confirmed');
  return data.data;
}

export async function updateQuestion(
  id: string,
  payload: QuestionRequestDTO
): Promise<QuestionResponseDTO> {
  const { data } = await api.put<ApiResponse<QuestionResponseDTO>>(`/questions/${id}`, payload);
  return data.data;
}

export async function deleteQuestion(id: string): Promise<void> {
  await api.delete<ApiResponse<void>>(`/questions/${id}`);
}

// ============================================================================
// SECTION 13: EXAMS SERVICE (docs/api-spec.md Section 13)
// ============================================================================

export async function getClassExams(
  classId: string,
  params: { courseId?: string; examType?: string; status?: string; page?: number; size?: number } = {}
): Promise<ExamResponseDTO[]> {
  const { data } = await api.get<ApiResponse<PaginatedResponse<ExamResponseDTO>>>(
    `/classes/${classId}/exams`,
    { params: { page: params.page ?? 0, size: params.size ?? 10, ...params } }
  );
  return data.data.items;
}

export async function publishExam(id: string): Promise<void> {
  await api.patch<ApiResponse<void>>(`/exams/${id}/publish`);
}

export async function unpublishExam(id: string): Promise<void> {
  await api.patch<ApiResponse<void>>(`/exams/${id}/unpublish`);
}

/**
 * Get summary stats for the top cards of TeacherExamManagementView
 */
export async function getQuizStatsSummary(classId: string = 'cs-202'): Promise<QuizStatsSummary> {
  const quizzes = await getQuizzes({ classId });
  const live = quizzes.filter((q) => q.status === 'live');
  const completed = quizzes.filter((q) => q.status === 'completed');
  const sum = (items: QuizItem[], pick: (q: QuizItem) => number | undefined) =>
    items.reduce((total, q) => total + (pick(q) || 0), 0);

  return {
    totalCount: quizzes.length,
    quizCount: quizzes.filter((q) => q.type === 'quiz').length,
    examCount: quizzes.filter((q) => q.type === 'exam').length,
    publishedCount: quizzes.filter((q) => q.status !== 'draft').length,
    liveCount: live.length,
    liveSubmittedStudents: sum(live, (q) => q.submittedCount),
    liveTotalStudents: sum(live, (q) => q.totalStudents),
    avgScore: completed.length ? Number((sum(completed, (q) => q.avgScore) / completed.length).toFixed(2)) : 0,
    // The list API carries none of the following, so they are zero rather than invented.
    avgScoreDiff: 0,
    ploPassRate: 0,
    complaintsCount: sum(quizzes, (q) => q.complaintCount),
    complaintsUrgentCount: 0,
  };
}
