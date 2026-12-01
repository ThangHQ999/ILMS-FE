import { z } from 'zod';

const stepSchema = z.object({
  conceptId: z.string(),
  label: z.string(),
  step: z.number().int(),
  state: z.enum(['NEW', 'LEARNING', 'UNCONFIRMED', 'REVIEW', 'MASTERED']),
  score: z.number().nullish().transform((value) => value ?? null),
  standard: z.number(),
  cloCodes: z.array(z.string()).default([]),
  questions: z.number().int(),
  reviewDue: z.boolean().default(false),
  locked: z.boolean().default(false),
  assessedStudents: z.number().int().nullish().transform((value) => value ?? null),
  totalStudents: z.number().int().nullish().transform((value) => value ?? null),
});

/** GET /api/v1/me/learning-path/preview */
export const learningPathSchema = z.object({
  targetConceptId: z.string(),
  alreadyMet: z.boolean(),
  startConceptId: z.string().nullish().transform((value) => value ?? null),
  nodes: z.array(stepSchema),
  edges: z.array(z.object({ source: z.string(), target: z.string() })),
  estimatedQuestions: z.number().int(),
  warnings: z.array(z.enum(['NO_PREREQUISITES', 'PREREQUISITE_LOOP', 'FEW_QUESTIONS'])).default([]),
  /** Class staff: the whole way, scored with the class average. */
  classView: z.boolean().default(false),
});

export type LearningPath = z.infer<typeof learningPathSchema>;

/** GET and PUT /api/v1/me/learning-path */
export const followedPathSchema = z.object({
  goal: z
    .object({ targetConceptId: z.string(), standard: z.number().nullish().transform((value) => value ?? null) })
    .nullish()
    .transform((value) => value ?? null),
  path: learningPathSchema.nullish().transform((value) => value ?? null),
});

export type FollowedPath = z.infer<typeof followedPathSchema>;
