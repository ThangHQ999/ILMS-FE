/**
 * Mastery Loop response shapes. Fields added by the backend rollout are `.nullish()` so the UI
 * keeps working against a server that does not send them (or runs the old engine).
 */
import { z } from 'zod';
import { pageResponseSchema } from '@/lib/page-response.schema';

export const masteryStatusSchema = z.enum([
  'NOT_STARTED',
  'WEAK',
  'DEVELOPING',
  'PROFICIENT',
  'MASTERED',
]);
export type MasteryStatus = z.infer<typeof masteryStatusSchema>;

/** Unknown engine names are treated as "not reported". */
export const masteryEngineSchema = z.enum(['latest-accuracy', 'ema']).nullish().catch(null);
export type MasteryEngine = z.infer<typeof masteryEngineSchema>;

const conceptHeaderSchema = z.object({
  conceptId: z.string(),
  conceptName: z.string(),
  category: z.string().nullish(),
});
export type ConceptHeader = z.infer<typeof conceptHeaderSchema>;

export const conceptCellSchema = conceptHeaderSchema.extend({
  masteryPercent: z.number().nullish(),
  masteryStatus: masteryStatusSchema,
  evidenceCount: z.number().default(0),
  correctCount: z.number().default(0),
  totalQuestions: z.number().default(0),
  retention: z.number().nullish(),
  isForgetting: z.boolean().nullish(),
  lastPracticedAt: z.string().nullish(),
  nextReviewAt: z.string().nullish(),
  inGraph: z.boolean().nullish(),
});
export type ConceptCell = z.infer<typeof conceptCellSchema>;

const heatmapStudentSchema = z.object({
  studentId: z.string(),
  studentName: z.string(),
  overallMastery: z.number().nullish(),
  evidenceCount: z.number().default(0),
  conceptMastery: z.array(conceptCellSchema),
  forgettingCount: z.number().nullish(),
});
export type HeatmapStudent = z.infer<typeof heatmapStudentSchema>;

const classAverageSchema = conceptHeaderSchema.extend({
  averageMastery: z.number().nullish(),
  masteryStatus: masteryStatusSchema,
  assessedStudents: z.number(),
  totalStudents: z.number(),
});
export type ClassAverage = z.infer<typeof classAverageSchema>;

export const classHeatmapSchema = z.object({
  classId: z.string(),
  className: z.string(),
  courseId: z.string(),
  courseTitle: z.string(),
  generatedAt: z.string().nullish(),
  concepts: z.array(conceptHeaderSchema),
  students: pageResponseSchema(heatmapStudentSchema),
  classAverages: z.array(classAverageSchema),
});
export type ClassHeatmap = z.infer<typeof classHeatmapSchema>;

const knowledgeGapSchema = conceptHeaderSchema.extend({
  averageMastery: z.number().nullish(),
  studentsBelow: z.number(),
  assessedStudents: z.number(),
  totalStudents: z.number(),
  percentBelow: z.number().nullish(),
  noQuestionAvailable: z.boolean().nullish(),
});
export type KnowledgeGap = z.infer<typeof knowledgeGapSchema>;

const atRiskStudentSchema = z.object({
  studentId: z.string(),
  studentName: z.string(),
  overallMastery: z.number().nullish(),
  weakConceptCount: z.number(),
  forgettingCount: z.number().nullish(),
});
export type AtRiskStudent = z.infer<typeof atRiskStudentSchema>;

export const classGapsSchema = z.object({
  classId: z.string(),
  courseId: z.string(),
  threshold: z.number(),
  gaps: z.array(knowledgeGapSchema),
  atRiskStudents: z.array(atRiskStudentSchema),
});
export type ClassGaps = z.infer<typeof classGapsSchema>;

const difficultySchema = z.string().nullish();

const answerEvidenceSchema = z.object({
  assessmentId: z.string(),
  assessmentTitle: z.string(),
  quizId: z.string(),
  questionId: z.string(),
  submittedAt: z.string(),
  correct: z.boolean(),
  difficulty: difficultySchema,
  source: z.enum(['QUIZ', 'EXAM']).nullish().catch(null),
  questionPreview: z.string().nullish(),
});
export type AnswerEvidence = z.infer<typeof answerEvidenceSchema>;

const practiceEvidenceSchema = z.object({
  sessionId: z.string(),
  questionId: z.string(),
  submittedAt: z.string(),
  correct: z.boolean(),
  difficulty: difficultySchema,
});
export type PracticeEvidence = z.infer<typeof practiceEvidenceSchema>;

const trendPointSchema = z.object({ date: z.string(), mastery: z.number() });
export type TrendPoint = z.infer<typeof trendPointSchema>;

export const studentConceptSchema = conceptCellSchema.extend({
  evidence: z.array(answerEvidenceSchema),
  lastAttemptAt: z.string().nullish(),
  trend: z.string().nullish(),
  trendPoints: z.array(trendPointSchema).nullish(),
  practiceEvidence: z.array(practiceEvidenceSchema).nullish(),
});
export type StudentConcept = z.infer<typeof studentConceptSchema>;

export const studentMasterySchema = z.object({
  studentId: z.string(),
  studentName: z.string().nullish(),
  overallMastery: z.number().nullish(),
  evidenceCount: z.number().nullish(),
  concepts: z.array(studentConceptSchema),
  forgettingCount: z.number().nullish(),
  dueCount: z.number().nullish(),
  classAverageOverall: z.number().nullish(),
  engine: masteryEngineSchema,
});
export type StudentMastery = z.infer<typeof studentMasterySchema>;

/* Shapes below are consumed by later phases (graph view, student pages, coverage, practice). */

export const masteryDeltaItemSchema = z.object({
  conceptId: z.string(),
  conceptName: z.string(),
  before: z.number().nullish(),
  after: z.number().nullish(),
  statusBefore: masteryStatusSchema.nullish(),
  statusAfter: masteryStatusSchema.nullish(),
  correct: z.number(),
  total: z.number(),
});
export type MasteryDeltaItem = z.infer<typeof masteryDeltaItemSchema>;

export const masteryDeltaSchema = z.object({
  attemptId: z.string(),
  available: z.boolean(),
  reason: z.enum(['WAITING_FOR_RESULTS', 'ENGINE_DISABLED']).nullish().catch(null),
  items: z.array(masteryDeltaItemSchema),
});
export type MasteryDelta = z.infer<typeof masteryDeltaSchema>;

const graphNodeSchema = z.object({
  id: z.string(),
  conceptId: z.string(),
  label: z.string(),
  category: z.string().nullish(),
  mastery: z.object({
    masteryPercent: z.number().nullish(),
    masteryStatus: masteryStatusSchema,
    retention: z.number().nullish(),
    isForgetting: z.boolean().nullish(),
    evidenceCount: z.number().nullish(),
    assessedStudents: z.number().nullish(),
    totalStudents: z.number().nullish(),
  }),
  hasQuestions: z.boolean().nullish(),
  /** A bank question that allows practice; absent from older servers. */
  hasPracticeQuestions: z.boolean().nullish(),
});

export const graphHeatmapSchema = z.object({
  courseId: z.string(),
  classId: z.string(),
  scope: z.enum(['CLASS_AVERAGE', 'STUDENT']),
  studentId: z.string().nullish(),
  nodes: z.array(graphNodeSchema),
  edges: z.array(
    z.object({
      id: z.string(),
      source: z.string(),
      target: z.string(),
      relation: z.string(),
      isPrerequisite: z.boolean(),
      /** Set for a link a teacher added, which can be removed. */
      prerequisiteId: z.string().nullish(),
    })
  ),
  rootCauseHints: z.array(
    z.object({ conceptId: z.string(), weakPrerequisiteIds: z.array(z.string()) })
  ),
});
export type GraphHeatmap = z.infer<typeof graphHeatmapSchema>;

const recommendationSchema = z.object({
  id: z.string(),
  type: z.enum(['FIX_WRONG', 'REVIEW_DUE', 'WEAK_CONCEPT', 'EXPLORE_NEW']),
  actionType: z.enum(['PRACTICE', 'THEORY', 'CONTINUE_SESSION']),
  conceptIds: z.array(z.string()),
  conceptNames: z.array(z.string()),
  reasonCode: z.enum([
    'WRONG_RECENTLY',
    'DUE_DAYS',
    'LOW_MASTERY',
    'NEW_CONCEPT',
    'NO_QUESTION',
  ]),
  reasonParams: z
    .object({ count: z.number().nullish(), days: z.number().nullish(), score: z.number().nullish() })
    .nullish(),
  priority: z.number(),
  dueSince: z.string().nullish(),
  masteryPercent: z.number().nullish(),
  masteryStatus: masteryStatusSchema.nullish(),
  estimatedQuestions: z.number().nullish(),
  existingSessionId: z.string().nullish(),
});
export type Recommendation = z.infer<typeof recommendationSchema>;

export const recommendationsSchema = z.object({
  generatedAt: z.string().nullish(),
  enabled: z.boolean(),
  items: z.array(recommendationSchema),
});
export type Recommendations = z.infer<typeof recommendationsSchema>;

export const practiceStatusSchema = z.enum(['CREATED', 'SUBMITTED', 'EXPIRED', 'ABANDONED']);
export type PracticeStatus = z.infer<typeof practiceStatusSchema>;

export const practiceModeSchema = z.enum(['FIX_WRONG', 'REVIEW_DUE', 'WEAK_CONCEPT', 'CONCEPT']);
export type PracticeMode = z.infer<typeof practiceModeSchema>;

export const practiceCreatedSchema = z.object({
  sessionId: z.string(),
  mode: practiceModeSchema,
  status: practiceStatusSchema,
  conceptIds: z.array(z.string()),
  questionCount: z.number(),
  expiresAt: z.string(),
  reused: z.boolean(),
});
export type PracticeCreated = z.infer<typeof practiceCreatedSchema>;

export const practiceResultSchema = z.object({
  sessionId: z.string(),
  status: z.literal('SUBMITTED'),
  scorePercent: z.number(),
  correctCount: z.number(),
  total: z.number(),
  items: z.array(
    z.object({
      questionId: z.string(),
      correct: z.boolean(),
      selectedOptionId: z.string().nullish(),
      correctOptionId: z.string(),
      explanation: z.string().nullish(),
      conceptIds: z.array(z.string()),
    })
  ),
  masteryDelta: z.array(masteryDeltaItemSchema),
});
export type PracticeResult = z.infer<typeof practiceResultSchema>;

export const practiceSessionSchema = z.object({
  sessionId: z.string(),
  classId: z.string(),
  courseId: z.string(),
  mode: practiceModeSchema,
  status: practiceStatusSchema,
  expiresAt: z.string(),
  questions: z.array(
    z.object({
      id: z.string(),
      content: z.string(),
      questionType: z.string(),
      options: z.array(z.object({ id: z.string(), content: z.string() })),
    })
  ),
  result: practiceResultSchema.nullish(),
});
export type PracticeSession = z.infer<typeof practiceSessionSchema>;

export const practiceAbandonedSchema = z.object({
  sessionId: z.string(),
  status: z.literal('ABANDONED'),
});

export const practiceHistorySchema = pageResponseSchema(
  z.object({
    sessionId: z.string(),
    mode: practiceModeSchema,
    status: practiceStatusSchema,
    scorePercent: z.number().nullish(),
    questionCount: z.number(),
    conceptNames: z.array(z.string()).nullish(),
    correctCount: z.number().nullish(),
    createdAt: z.string(),
    submittedAt: z.string().nullish(),
    expiresAt: z.string(),
  })
);
export type PracticeHistory = z.infer<typeof practiceHistorySchema>;
export type PracticeHistoryItem = PracticeHistory['items'][number];
