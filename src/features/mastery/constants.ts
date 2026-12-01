/** Students per heatmap page (PRD §9 #13). */
export const HEATMAP_PAGE_SIZE = 50;

/** Backend default threshold for knowledge gaps. */
export const GAP_THRESHOLD = 50;

/** Below this many graded answers a score is flagged as a small sample. */
export const SMALL_SAMPLE_EVIDENCE = 3;

export const HEATMAP_STALE_TIME = 30_000;

/** Error codes added by the Mastery Loop contract; the UI maps by `ApiError.errorCode`. */
export const MASTERY_ERROR_CODES = {
  sessionNotFound: 'PRACTICE_SESSION_NOT_FOUND',
  sessionClosed: 'PRACTICE_SESSION_CLOSED',
  noQuestions: 'PRACTICE_NO_QUESTIONS',
  rateLimited: 'PRACTICE_RATE_LIMITED',
  engineDisabled: 'MASTERY_ENGINE_DISABLED',
  pathTargetUnknown: 'LEARNING_PATH_TARGET_UNKNOWN',
  pathStandardTooLow: 'LEARNING_PATH_STANDARD_TOO_LOW',
  accessDenied: 'CLASS_ACCESS_DENIED',
  attemptNotFound: 'QUIZ_ATTEMPT_NOT_FOUND',
  graphNotFound: 'KNOWLEDGE_GRAPH_NOT_FOUND',
  invalidGraph: 'INVALID_KNOWLEDGE_GRAPH',
  graphUnavailable: 'KNOWLEDGE_GRAPH_UNAVAILABLE',
  prerequisiteExists: 'PREREQUISITE_EXISTS',
  prerequisiteCycle: 'PREREQUISITE_CYCLE',
  prerequisiteUnknownConcept: 'PREREQUISITE_CONCEPT_UNKNOWN',
  prerequisiteNotFound: 'PREREQUISITE_NOT_FOUND',
} as const;

export const PRACTICE_PATH = '/competency/practice';
export const MY_MASTERY_PATH = '/competency';
export const HISTORY_PAGE_SIZE = 20;

interface HeatmapKeyParams {
  classId: string;
  courseId: string;
  page: number;
  size: number;
  search: string;
}

export const masteryKeys = {
  all: ['mastery'] as const,
  classHeatmaps: () => [...masteryKeys.all, 'class-heatmap'] as const,
  classHeatmap: (params: HeatmapKeyParams) => [...masteryKeys.classHeatmaps(), params] as const,
  gapsList: () => [...masteryKeys.all, 'gaps'] as const,
  gaps: (classId: string, courseId: string, threshold: number) =>
    [...masteryKeys.gapsList(), classId, courseId, threshold] as const,
  students: () => [...masteryKeys.all, 'student'] as const,
  student: (classId: string, studentId: string, courseId: string) =>
    [...masteryKeys.students(), classId, studentId, courseId] as const,
  graphs: () => [...masteryKeys.all, 'graph'] as const,
  graph: (courseId: string, classId: string, studentId: string | null) =>
    [...masteryKeys.graphs(), courseId, classId, studentId] as const,
  delta: (classId: string, attemptId: string) =>
    [...masteryKeys.all, 'delta', classId, attemptId] as const,
  studentClasses: () => [...masteryKeys.all, 'student-classes'] as const,
  studentCourses: (classId: string) => [...masteryKeys.all, 'student-courses', classId] as const,
  recommendationsList: () => [...masteryKeys.all, 'recommendations'] as const,
  recommendations: (classId: string, courseId: string) =>
    [...masteryKeys.recommendationsList(), classId, courseId] as const,
  practiceSessions: () => [...masteryKeys.all, 'practice'] as const,
  practiceHistory: (classId: string, courseId: string, status: string | null, page: number) =>
    [...masteryKeys.practiceSessions(), 'history', classId, courseId, status, page] as const,
  practiceSession: (sessionId: string) =>
    [...masteryKeys.practiceSessions(), sessionId] as const,
};
