import { z } from 'zod';

// ============================================================================
// 1. ENUMS & CORE DOMAIN TYPES
// ============================================================================

export const QuizStatusEnum = z.enum(['DRAFT', 'PUBLISHED', 'LIVE', 'COMPLETED', 'ARCHIVED']);
export type QuizStatus = z.infer<typeof QuizStatusEnum>;

export const ScoringStrategyEnum = z.enum(['HIGHEST_SCORE', 'LATEST_ATTEMPT', 'AVERAGE_SCORE']);
export type ScoringStrategy = z.infer<typeof ScoringStrategyEnum>;

export const BloomLevelEnum = z.enum([
  'REMEMBER', // Nhớ (Bloom 1)
  'UNDERSTAND', // Hiểu (Bloom 2)
  'APPLY', // Vận dụng (Bloom 3)
  'ANALYZE', // Phân tích (Bloom 4)
  'EVALUATE', // Đánh giá (Bloom 5)
  'CREATE', // Sáng tạo (Bloom 6)
]);
export type BloomLevel = z.infer<typeof BloomLevelEnum>;

export const QuestionTypeEnum = z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'ESSAY']);
export type QuestionType = z.infer<typeof QuestionTypeEnum>;

export const DifficultyLevelEnum = z.enum(['EASY', 'MEDIUM', 'HARD']);
export type DifficultyLevel = z.infer<typeof DifficultyLevelEnum>;

// ============================================================================
// 2. QUESTION & QUESTION BANK SCHEMAS (docs/api-spec.md Section 9.2)
// ============================================================================

/**
 * Single Answer Option in Quiz Response / Question Response
 */
export const answerOptionSchema = z.object({
  id: z.string().optional(),
  content: z.string(),
  isCorrect: z.boolean().optional(),
});

export type AnswerOptionDTO = z.infer<typeof answerOptionSchema>;

/**
 * Question Detail in Quiz / Question Bank
 * docs/api-spec.md Section 9.2 (Enhanced with Bloom, Code, Image & PLO)
 */
export const questionResponseSchema = z.object({
  id: z.string(),
  bankQuestionId: z.string().nullish(),
  orderIndex: z.number().optional(),
  point: z.number().optional(),
  content: z.string(),
  questionType: QuestionTypeEnum,
  difficultyLevel: DifficultyLevelEnum,
  bloomLevel: BloomLevelEnum.optional(),
  explanation: z.string().optional().nullable(),
  codeSnippet: z.string().optional().nullable(),
  codeLanguage: z.string().optional().nullable(),
  diagramData: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  ploId: z.string().optional().nullable(),
  answers: z.array(answerOptionSchema).default([]),
  conceptIds: z.array(z.string()).default([]),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type QuestionResponseDTO = z.infer<typeof questionResponseSchema>;

/**
 * Concept tag of a bank question (backend `ConceptMappingDTO`).
 * `conceptId` is the canonical code of the course concept, not a mapping row id.
 */
export const conceptMappingSchema = z.object({
  conceptId: z.string(),
  name: z.string(),
  isPrimary: z.boolean().nullish(),
  source: z.enum(['MANUAL', 'AI']).nullish().catch(null),
  confidence: z.number().nullish(),
});

export type ConceptMapping = z.infer<typeof conceptMappingSchema>;

/**
 * Question Creation Payload in Question Bank
 * Endpoint: POST /api/v1/questions
 * docs/api-spec.md Section 9.2 (Enhanced with Bloom, Code, Image & PLO)
 */
export const questionRequestSchema = z.object({
  // Omit to keep the existing mappings on update; `[]` removes all of them.
  concepts: z.array(conceptMappingSchema).optional(),
  // Omit to keep the stored value.
  allowPractice: z.boolean().optional(),
  courseId: z.string().uuid().optional(),
  content: z.string().min(1, 'Nội dung câu hỏi không được để trống'),
  questionType: QuestionTypeEnum.default('SINGLE_CHOICE'),
  difficultyLevel: DifficultyLevelEnum.default('MEDIUM'),
  bloomLevel: BloomLevelEnum.optional().default('UNDERSTAND'),
  explanation: z.string().optional().default(''),
  codeSnippet: z.string().optional().nullable(),
  codeLanguage: z.string().optional().nullable(),
  diagramData: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  ploId: z.string().optional().nullable(),
  answers: z
    .array(
      z.object({
        content: z.string().min(1, 'Nội dung đáp án không được để trống'),
        isCorrect: z.boolean().default(false),
      })
    )
    .min(2, 'Cần tối thiểu 2 lựa chọn đáp án'),
});

export type QuestionRequestDTO = z.input<typeof questionRequestSchema>;

// ============================================================================
// 3. QUIZ SCHEMAS (docs/api-spec.md Section 10)
// ============================================================================

/**
 * Quiz Creation / Update Request Payload
 * Endpoint: POST /api/v1/quizzes & PUT /api/v1/quizzes/{id}
 * docs/api-spec.md Section 10.1 (Enhanced with status, chapter, PLOs, security)
 */
export const quizRequestSchema = z.object({
  classId: z.string().min(1, 'Mã lớp học không được để trống'),
  courseId: z.string().uuid().optional(),
  sourceQuizId: z.string().uuid().optional(),
  countsTowardGrade: z.boolean().optional(),
  maxScore: z.number().positive().optional(),
  title: z.string().min(1, 'Tiêu đề đề thi không được để trống'),
  description: z.string().optional().default(''),
  status: QuizStatusEnum.optional().default('DRAFT'),
  chapter: z.string().optional(),
  durationMinutes: z.number().int().positive('Thời gian làm bài phải lớn hơn 0'),
  maxAttempts: z.number().int().min(1, 'Số lần làm bài tối thiểu là 1').default(1),
  passingScore: z.number().optional().default(5.0),
  scoringStrategy: ScoringStrategyEnum.optional().default('HIGHEST_SCORE'),
  shuffleQuestions: z.boolean().default(true),
  shuffleAnswers: z.boolean().default(true),
  fullscreenLock: z.boolean().optional().default(true),
  tabSwitchLimit: z.number().int().min(0).optional().default(3),
  lockAnswersUntilDeadline: z.boolean().optional().default(true),
  proctoringEnabled: z.boolean().optional().default(false),
  ploIds: z.array(z.string()).optional().default([]),
  startTime: z.string().min(1, 'Thời gian bắt đầu không được để trống').optional(),
  endTime: z.string().min(1, 'Thời gian kết thúc không được để trống').optional(),
});

export type QuizRequestDTO = z.input<typeof quizRequestSchema>;

/**
 * Quiz Response DTO from Backend
 * Endpoint: GET /api/v1/quizzes/{id} & GET /api/v1/quizzes
 * docs/api-spec.md Section 10.1
 */
export const quizResponseSchema = z.object({
  id: z.string(),
  classId: z.string(),
  courseId: z.string().nullish(),
  assessmentId: z.string().nullish(),
  isPublished: z.boolean().optional(),
  countsTowardGrade: z.boolean().optional(),
  maxScore: z.number().optional(),
  title: z.string(),
  description: z.string().optional().nullable(),
  status: QuizStatusEnum.optional().default('DRAFT'),
  chapter: z.string().optional().nullable(),
  durationMinutes: z.number(),
  maxAttempts: z.number(),
  passingScore: z.number().optional().default(5.0),
  scoringStrategy: ScoringStrategyEnum.optional().default('HIGHEST_SCORE'),
  shuffleQuestions: z.boolean(),
  shuffleAnswers: z.boolean(),
  fullscreenLock: z.boolean().optional().default(true),
  tabSwitchLimit: z.number().optional().default(3),
  lockAnswersUntilDeadline: z.boolean().optional().default(true),
  proctoringEnabled: z.boolean().optional().default(false),
  ploIds: z.array(z.string()).optional().default([]),
  startTime: z.string(),
  endTime: z.string(),
  totalQuestions: z.number().optional(),
  totalPoints: z.number().optional(),
  questions: z.array(questionResponseSchema).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type QuizResponseDTO = z.infer<typeof quizResponseSchema>;

/**
 * Quiz Single Question Addition Payload
 * Endpoint: POST /api/v1/quizzes/{id}/questions
 */
export const addQuizQuestionSchema = z.object({
  questionId: z.string().optional(),
  bankQuestionId: z.string().optional(),
  point: z.number().optional().default(1.0),
  score: z.number().optional(),
  orderIndex: z.number().int().min(0).default(0),
  questionText: z.string().optional(),
  questionType: z.string().optional(),
  explanation: z.string().optional(),
  optionA: z.string().optional(),
  optionB: z.string().optional(),
  optionC: z.string().optional(),
  optionD: z.string().optional(),
  correctAnswer: z.string().optional(),
});

export type AddQuizQuestionRequestDTO = z.infer<typeof addQuizQuestionSchema>;

/**
 * Batch Add Questions Payload
 * Endpoint: POST /api/v1/quizzes/{id}/questions/batch
 */
export const batchQuizQuestionSchema = z.object({
  questions: z.array(addQuizQuestionSchema).min(1, 'Cần ít nhất một câu hỏi trong danh sách thêm theo lô'),
});

export type BatchQuizQuestionRequestDTO = z.infer<typeof batchQuizQuestionSchema>;

/**
 * AI Exam Blueprint Generation Request Payload
 * Endpoint: POST /api/v1/quizzes/generate-ai
 */
export const quizGenerateAiSchema = z.object({
  classId: z.string().min(1),
  prompt: z.string().min(1, 'Mô tả yêu cầu sinh đề không được để trống'),
  documentSourceUrl: z.string().optional(),
  questionCount: z.number().int().positive().default(20),
  difficultyDistribution: z
    .object({
      remember: z.number().optional().default(30),
      understand: z.number().optional().default(40),
      apply: z.number().optional().default(20),
      analyze: z.number().optional().default(10),
    })
    .optional(),
});

export type QuizGenerateAiRequestDTO = z.input<typeof quizGenerateAiSchema>;

/**
 * Quiz Play Response (Secure version without answers/scores)
 * Endpoint: GET /api/v1/quizzes/{id}/play
 * docs/api-spec.md Section 10.2
 */
export const quizPlayResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional().nullable(),
  durationMinutes: z.number(),
  fullscreenLock: z.boolean().optional().default(false),
  tabSwitchLimit: z.number().optional().default(3),
  questions: z.array(
    z.object({
      id: z.string(),
      content: z.string(),
      questionType: z.string(),
      bloomLevel: BloomLevelEnum.optional(),
      codeSnippet: z.string().optional().nullable(),
      codeLanguage: z.string().optional().nullable(),
      diagramData: z.string().optional().nullable(),
      imageUrl: z.string().optional().nullable(),
      orderIndex: z.number(),
      answers: z.array(
        z.object({
          id: z.string(),
          content: z.string(),
        })
      ),
    })
  ),
});

export type QuizPlayResponseDTO = z.infer<typeof quizPlayResponseSchema>;

/**
 * Quiz Attempt Initiation Response
 * Endpoint: POST /api/v1/quizzes/{id}/attempts
 * docs/api-spec.md Section 10.2
 */
export const quizAttemptResponseSchema = z.object({
  id: z.string(),
  quizId: z.string(),
  userId: z.string().optional(),
  status: z.enum(['IN_PROGRESS', 'SUBMITTED', 'GRADED', 'EXPIRED']),
  startTime: z.string().optional(),
  endTime: z.string().optional().nullable(),
  remainingSeconds: z.number().optional(),
});

export type QuizAttemptResponseDTO = z.infer<typeof quizAttemptResponseSchema>;

/**
 * Quiz Submit Request Payload
 * Endpoint: POST /api/v1/quizzes/{id}/attempts/{attemptId}/submit
 * docs/api-spec.md Section 10.2
 */
export const quizSubmitRequestSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedAnswerIds: z.array(z.string()),
    })
  ),
});

export type QuizSubmitRequestDTO = z.infer<typeof quizSubmitRequestSchema>;

/**
 * Quiz Result Detail Response
 * Endpoint: GET /api/v1/quizzes/{id}/attempts/{attemptId}/result
 * docs/api-spec.md Section 10.2
 */
export const quizAttemptResultSchema = z.object({
  attemptId: z.string(),
  quizId: z.string(),
  score: z.number(),
  maxScore: z.number(),
  passed: z.boolean(),
  correctCount: z.number(),
  totalQuestions: z.number(),
  submittedAt: z.string(),
  feedback: z.string().optional().nullable(),
  questionResults: z
    .array(
      z.object({
        questionId: z.string(),
        isCorrect: z.boolean(),
        point: z.number(),
        explanation: z.string().optional().nullable(),
      })
    )
    .optional(),
});

export type QuizAttemptResultDTO = z.infer<typeof quizAttemptResultSchema>;

// ============================================================================
// 4. PROCTORING & MONITORING SCHEMAS (docs/api-spec.md Section 10.3)
// ============================================================================

export const proctorViolationEventSchema = z.object({
  attemptId: z.string(),
  eventType: z.enum(['TAB_SWITCH', 'FULLSCREEN_EXIT', 'MULTIPLE_FACES', 'NO_FACE', 'COPY_PASTE']),
  detail: z.string().optional(),
  occurredAt: z.string(),
});

export type ProctorViolationEventDTO = z.infer<typeof proctorViolationEventSchema>;

export const proctorSessionSchema = z.object({
  attemptId: z.string(),
  studentId: z.string(),
  studentName: z.string(),
  studentCode: z.string(),
  ipAddress: z.string().optional(),
  status: z.enum(['ONLINE', 'IDLE', 'WARNING', 'DISCONNECTED', 'SUBMITTED']),
  tabSwitchCount: z.number().default(0),
  answeredQuestions: z.number().default(0),
  totalQuestions: z.number().default(20),
  lastActiveAt: z.string(),
});

export type ProctorSessionDTO = z.infer<typeof proctorSessionSchema>;

// ============================================================================
// 5. COMPLAINTS & REGRADING SCHEMAS (docs/api-spec.md Section 10.4)
// ============================================================================

export const quizComplaintSchema = z.object({
  id: z.string(),
  quizId: z.string(),
  attemptId: z.string(),
  studentId: z.string(),
  studentName: z.string(),
  questionId: z.string(),
  questionContent: z.string(),
  reason: z.string(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
  currentScore: z.number(),
  adjustedScore: z.number().optional().nullable(),
  instructorNote: z.string().optional().nullable(),
  createdAt: z.string(),
  resolvedAt: z.string().optional().nullable(),
});

export type QuizComplaintDTO = z.infer<typeof quizComplaintSchema>;

export const resolveComplaintSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  adjustedScore: z.number().optional(),
  instructorNote: z.string().min(1, 'Lý do phê duyệt/bác bỏ không được để trống'),
});

export type ResolveComplaintRequestDTO = z.infer<typeof resolveComplaintSchema>;

// ============================================================================
// 6. ANALYTICS & BLOOM SCHEMAS (docs/api-spec.md Section 10.5)
// ============================================================================

const quizAnalyticsContextSchema = z.object({
  classId: z.string().nullish(),
  className: z.string().nullish(),
  courseId: z.string().nullish(),
  courseName: z.string().nullish(),
  title: z.string(),
  state: z.enum(['DRAFT', 'UPCOMING', 'OPEN', 'CLOSED']),
  maxScore: z.number().positive(),
  passingScore: z.number().nullish(),
  questionCount: z.number().int().nonnegative().nullish(),
  opensAt: z.string().nullish(),
  closesAt: z.string().nullish(),
});

export const quizAnalyticsLearnerState = z.enum(['NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'EXPIRED']);

const quizAnalyticsLearnerSchema = z.object({
  studentId: z.string(),
  studentName: z.string(),
  state: quizAnalyticsLearnerState,
  score: z.number().nullable(),
  submittedAt: z.string().nullish(),
});

const quizAnalyticsQuestionSchema = z.object({
  questionId: z.string(),
  orderIndex: z.number().int(),
  content: z.string(),
  correctCount: z.number().int().nonnegative(),
  incorrectCount: z.number().int().nonnegative(),
  unansweredCount: z.number().int().nonnegative(),
});

export const quizAnalyticsSchema = z.object({
  quizId: z.string(),
  context: quizAnalyticsContextSchema.optional(),
  enrolledCount: z.number().int().nonnegative().nullish(),
  submittedCount: z.number().int().nonnegative().nullish(),
  totalParticipants: z.number().int().nonnegative(),
  averageScore: z.number().nullish(),
  highestScore: z.number().nullish(),
  lowestScore: z.number().nullish(),
  passRate: z.number().nullish(),
  scoreDistribution: z.record(z.string(), z.number().int().nonnegative()),
  bloomDistribution: z.record(z.string(), z.number()).nullish(),
  discriminationIndex: z.number().nullish(),
  learners: z.array(quizAnalyticsLearnerSchema).optional(),
  questions: z.array(quizAnalyticsQuestionSchema).optional(),
});

export type QuizAnalyticsDTO = z.infer<typeof quizAnalyticsSchema>;
export type QuizAnalyticsLearner = z.infer<typeof quizAnalyticsLearnerSchema>;
export type QuizAnalyticsQuestion = z.infer<typeof quizAnalyticsQuestionSchema>;
export type QuizAnalyticsContext = z.infer<typeof quizAnalyticsContextSchema>;

// ============================================================================
// 7. EXAM DTO SCHEMAS (docs/api-spec.md Section 13)
// ============================================================================

export const examRequestSchema = z.object({
  courseId: z.string(),
  title: z.string().min(1, 'Tiêu đề kỳ thi không được để trống'),
  description: z.string().optional().default(''),
  examType: z.enum(['FINAL', 'MIDTERM', 'REGULAR']).default('REGULAR'),
  durationMinutes: z.number().int().positive(),
  startTime: z.string(),
  endTime: z.string(),
});

export type ExamRequestDTO = z.infer<typeof examRequestSchema>;

export const examResponseSchema = z.object({
  id: z.string(),
  courseId: z.string().optional(),
  classId: z.string().optional(),
  title: z.string(),
  description: z.string().optional().nullable(),
  examType: z.enum(['FINAL', 'MIDTERM', 'REGULAR']),
  status: z.enum(['DRAFT', 'PUBLISHED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED']).optional(),
  durationMinutes: z.number(),
  startTime: z.string(),
  endTime: z.string(),
  isPublished: z.boolean().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type ExamResponseDTO = z.infer<typeof examResponseSchema>;

// ============================================================================
// 8. FRONTEND UI MODELS (For Teacher Views)
// ============================================================================

export type ExamCategoryType = 'all' | 'quiz' | 'exam' | 'live' | 'completed' | 'draft';

export interface QuizItem {
  id: string;
  code: string;
  className: string;
  classId: string;
  courseId?: string | null;
  assessmentId?: string | null;
  title: string;
  type: 'quiz' | 'exam' | 'draft';
  status: 'live' | 'upcoming' | 'completed' | 'complaints' | 'draft' | 'pending';
  badgeLabel: string;
  badgeType: 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'gray' | 'emerald';
  durationMinutes: number;
  questionCount: number;
  attemptsInfo: string;
  securityInfo: string;
  // Live stats
  submittedCount?: number;
  totalStudents?: number;
  remainingTime?: string;
  // Completed stats
  avgScore?: number;
  maxScore?: number;
  ploRate?: number;
  discriminationIndex?: number;
  // Complaint stats
  complaintCount?: number;
  complaintNote?: string;
  // Dates
  startTime: string;
  endTime: string;
}

export interface QuizStatsSummary {
  totalCount: number;
  quizCount: number;
  examCount: number;
  publishedCount: number;
  liveCount: number;
  liveSubmittedStudents: number;
  liveTotalStudents: number;
  avgScore: number;
  avgScoreDiff: number;
  ploPassRate: number;
  complaintsCount: number;
  complaintsUrgentCount: number;
}
