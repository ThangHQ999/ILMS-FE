import { z } from 'zod';

export const conceptCoverageSchema = z.object({
  totalQuestions: z.number(),
  unmappedQuestions: z.array(
    z.object({
      quizQuestionId: z.string().nullish(),
      bankQuestionId: z.string().nullish(),
      preview: z.string().nullish(),
      reason: z.enum(['NO_BANK_QUESTION', 'NO_CONCEPT', 'OTHER_COURSE']),
    })
  ),
  lowConfidence: z.array(
    z.object({
      quizQuestionId: z.string().nullish(),
      bankQuestionId: z.string(),
      conceptId: z.string(),
      conceptName: z.string(),
      confidence: z.number().nullish(),
    })
  ),
});
export type ConceptCoverage = z.infer<typeof conceptCoverageSchema>;

export const conceptResyncSchema = z.object({
  updatedQuestions: z.number(),
  stillUnmapped: z.number(),
});
export type ConceptResync = z.infer<typeof conceptResyncSchema>;

/** AI tags under this confidence need a teacher to confirm them. */
export const LOW_CONFIDENCE = 0.6;
