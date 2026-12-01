import { z } from 'zod';
import { bloomLevelSchema } from './plo.schema';

export const attainmentStatusSchema = z.enum([
  'NOT_ASSESSED',
  'BELOW',
  'APPROACHING',
  'MET',
  'EXCEEDED',
]);
export type AttainmentStatus = z.infer<typeof attainmentStatusSchema>;

/*
 * The shapes below read the backend's field names (`dto/attainment`) and hand the screens the names
 * they use. Nothing is filled in for a value the server did not send, apart from empty lists and counts.
 */
const text = z.string().nullish().transform((value) => value ?? undefined);
const score = z.number().nullish().transform((value) => value ?? 0);
const target = z.number().nullish().transform((value) => value ?? null);

export const classCloAttainmentSchema = z
  .object({
    cloId: z.string(),
    code: z.string(),
    description: text,
    bloomLevel: bloomLevelSchema,
    targetScore: target,
    classAverageScore: score,
    classAverageStatus: attainmentStatusSchema,
    metCount: score,
    metPercentage: score,
    totalStudents: score,
  })
  .transform((raw) => ({
    cloId: raw.cloId,
    cloCode: raw.code,
    cloName: raw.description,
    bloomLevel: raw.bloomLevel,
    targetScore: raw.targetScore,
    averageAttainmentScore: raw.classAverageScore,
    status: raw.classAverageStatus,
    studentsMetCount: raw.metCount,
    /** Share of the class that met the outcome. */
    attainmentRate: raw.metPercentage,
    totalStudents: raw.totalStudents,
  }));
export type ClassCloAttainment = z.infer<typeof classCloAttainmentSchema>;

export const classPloSummarySchema = z
  .object({
    ploId: z.string(),
    code: z.string(),
    description: text,
    indirectAttainment: score,
    status: attainmentStatusSchema,
  })
  .transform((raw) => ({
    ploId: raw.ploId,
    ploCode: raw.code,
    ploName: raw.description,
    averageAttainmentScore: raw.indirectAttainment,
    status: raw.status,
  }));
export type ClassPloSummary = z.infer<typeof classPloSummarySchema>;

export const classOutcomeAttainmentSchema = z
  .object({
    classId: z.string(),
    className: text,
    courseId: z.string(),
    courseTitle: text,
    clos: z.array(classCloAttainmentSchema).default([]),
    ploSummary: z.array(classPloSummarySchema).default([]),
  })
  .transform((raw) => ({
    classId: raw.classId,
    className: raw.className,
    courseId: raw.courseId,
    courseName: raw.courseTitle,
    // The server sends the class size with each outcome.
    totalStudents: raw.clos[0]?.totalStudents ?? 0,
    cloAttainments: raw.clos,
    ploSummaries: raw.ploSummary,
  }));
export type ClassOutcomeAttainment = z.infer<typeof classOutcomeAttainmentSchema>;

export const studentConceptBreakdownSchema = z
  .object({
    conceptId: z.string(),
    conceptName: z.string(),
    weight: score,
    mastery: score,
  })
  .transform((raw) => ({
    conceptId: raw.conceptId,
    conceptName: raw.conceptName,
    weight: raw.weight,
    accuracy: raw.mastery,
  }));
export type StudentConceptBreakdown = z.infer<typeof studentConceptBreakdownSchema>;

export const studentCloAttainmentSchema = z
  .object({
    cloId: z.string(),
    code: z.string(),
    description: text,
    bloomLevel: bloomLevelSchema,
    targetScore: target,
    attainmentScore: score,
    attainmentStatus: attainmentStatusSchema,
    evidenceCount: score,
    conceptBreakdown: z.array(studentConceptBreakdownSchema).default([]),
  })
  .transform((raw) => ({
    cloId: raw.cloId,
    cloCode: raw.code,
    cloDescription: raw.description,
    bloomLevel: raw.bloomLevel,
    targetScore: raw.targetScore,
    attainmentScore: raw.attainmentScore,
    status: raw.attainmentStatus,
    evidenceCount: raw.evidenceCount,
    conceptBreakdowns: raw.conceptBreakdown,
  }));
export type StudentCloAttainment = z.infer<typeof studentCloAttainmentSchema>;

export const studentPloAttainmentSchema = z
  .object({
    ploId: z.string(),
    code: z.string(),
    description: text,
    indirectScore: score,
    status: attainmentStatusSchema,
  })
  .transform((raw) => ({
    ploId: raw.ploId,
    ploCode: raw.code,
    ploDescription: raw.description,
    calculatedScore: raw.indirectScore,
    status: raw.status,
  }));
export type StudentPloAttainment = z.infer<typeof studentPloAttainmentSchema>;

export const studentOutcomeAttainmentSchema = z.object({
  studentId: z.string(),
  studentName: z.string(),
  avatarUrl: z.string().nullable().optional(),
  classId: z.string(),
  className: text,
  courseId: z.string(),
  courseTitle: text,
  overallAttainmentRate: score,
  metCloCount: score,
  totalCloCount: score,
  cloAttainments: z.array(studentCloAttainmentSchema).default([]),
  ploAttainments: z.array(studentPloAttainmentSchema).default([]),
});
export type StudentOutcomeAttainment = z.infer<typeof studentOutcomeAttainmentSchema>;
