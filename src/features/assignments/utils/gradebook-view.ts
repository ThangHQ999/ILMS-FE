import type { CourseClassGradebook } from '../schemas/classwork.schema';

type Assessment = CourseClassGradebook['assessments'][number];
type Student = CourseClassGradebook['students']['items'][number];

export interface GradeEntry {
  score: number | null;
  scoreMax: number | null;
  status: string;
  submissionId: string | null;
}

export type StudentGradeRow = GradeEntry & { assessment: Assessment };
export type AssessmentGradeRow = GradeEntry & { studentId: string; studentName: string };

export interface GradeSummary {
  total: number;
  submitted: number;
  /** Submitted work that still has to be graded. */
  waiting: number;
  /** Mean of the graded work as percentages, unweighted; null when nothing is graded. */
  averagePercent: number | null;
}

function entry(assessment: Assessment, cell: Student['cells'][number] | undefined): GradeEntry {
  return {
    score: cell?.score ?? null,
    scoreMax: cell?.scoreMax ?? assessment.scoreMax ?? null,
    status: cell?.status ?? 'NOT_SUBMITTED',
    submissionId: cell?.submissionId ?? null,
  };
}

export function studentRows(assessments: Assessment[], student: Student): StudentGradeRow[] {
  const cells = new Map(student.cells.map((cell) => [cell.assessmentId, cell]));
  return assessments.map((assessment) => ({ assessment, ...entry(assessment, cells.get(assessment.id)) }));
}

export function assessmentRows(assessment: Assessment, students: Student[]): AssessmentGradeRow[] {
  return students.map((student) => ({
    studentId: student.studentId,
    studentName: student.studentName,
    ...entry(assessment, student.cells.find((cell) => cell.assessmentId === assessment.id)),
  }));
}

export function isSubmitted({ status, score }: Pick<GradeEntry, 'status' | 'score'>): boolean {
  return score != null || (status !== 'NOT_SUBMITTED' && status !== 'IN_PROGRESS');
}

export function averagePercent(entries: Array<Pick<GradeEntry, 'score' | 'scoreMax'>>): number | null {
  const percents = entries.flatMap(({ score, scoreMax }) =>
    score != null && scoreMax ? [(score / scoreMax) * 100] : []);
  return percents.length ? percents.reduce((sum, value) => sum + value, 0) / percents.length : null;
}

export function summarize(entries: GradeEntry[]): GradeSummary {
  return {
    total: entries.length,
    submitted: entries.filter(isSubmitted).length,
    waiting: entries.filter((item) => item.status === 'SUBMITTED' && item.score == null).length,
    averagePercent: averagePercent(entries),
  };
}
