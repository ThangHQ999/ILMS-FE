/**
 * Safe save of a course knowledge graph. Saving can rename or drop concept codes that questions are
 * tagged with, and replaces the published graphs of the course's documents, so every destructive write
 * is previewed first and needs confirmation when it would.
 */
import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import { ApiError } from '@/types/common';

export const graphSavePreviewSchema = z.object({
  changed: z.array(
    z.object({
      nodeId: z.string().nullish(),
      label: z.string().nullish(),
      oldCode: z.string().nullish(),
      newCode: z.string().nullish(),
      questionCount: z.number(),
    })
  ),
  removed: z.array(
    z.object({ conceptId: z.string(), label: z.string().nullish(), questionCount: z.number() })
  ),
  addedCount: z.number(),
  requiresConfirmation: z.boolean(),
  /** Documents whose published graph the save replaces; absent from older servers. */
  replacedDocuments: z
    .array(z.object({ materialId: z.string(), title: z.string().nullish() }))
    .default([]),
});
export type GraphSavePreview = z.infer<typeof graphSavePreviewSchema>;

export type GraphSaveFailure = 'previewFailed' | 'aiUnavailable';

export type GraphSaveResult<T> =
  | { status: 'saved'; value: T }
  | { status: 'cancelled' }
  | { status: 'failed'; reason: GraphSaveFailure };

interface SaveSafelyInput<Body, T> {
  /** The write endpoint; `/preview` is appended for the dry run. */
  endpoint: string;
  body: Body;
  save: (body: Body & { confirmCodeChanges?: boolean }) => Promise<T>;
  confirm: (preview: GraphSavePreview) => Promise<boolean>;
}

async function previewGraphSave(endpoint: string, body: unknown): Promise<GraphSavePreview> {
  const { data } = await api.post<ApiResponse<unknown>>(`${endpoint}/preview`, body);
  return graphSavePreviewSchema.parse(data.data);
}

function httpStatus(error: unknown): number | null {
  return error instanceof ApiError ? error.httpStatus : null;
}

/**
 * Previews, asks when needed, then saves. Nothing is written if the preview fails. A 409
 * `CONCEPT_CODES_WOULD_CHANGE` (the course changed meanwhile) previews once more; other save errors
 * are thrown to the caller.
 */
export async function saveGraphSafely<Body extends object, T>({
  endpoint,
  body,
  save,
  confirm,
}: SaveSafelyInput<Body, T>): Promise<GraphSaveResult<T>> {
  for (let attempt = 0; ; attempt += 1) {
    let preview: GraphSavePreview;
    try {
      preview = await previewGraphSave(endpoint, body);
    } catch (error) {
      return { status: 'failed', reason: httpStatus(error) === 502 ? 'aiUnavailable' : 'previewFailed' };
    }
    // After a conflict the user is asked again even if the new preview looks clean.
    const confirmsCodes = preview.requiresConfirmation || attempt > 0;
    const needsConfirm = confirmsCodes || preview.replacedDocuments.length > 0;
    if (needsConfirm && !(await confirm(preview))) return { status: 'cancelled' };

    try {
      // Replaced documents alone do not set the flag: the server still refuses new code changes.
      const value = await save(confirmsCodes ? { ...body, confirmCodeChanges: true } : body);
      return { status: 'saved', value };
    } catch (error) {
      if (httpStatus(error) === 502) return { status: 'failed', reason: 'aiUnavailable' };
      const isConflict =
        error instanceof ApiError && error.errorCode === 'CONCEPT_CODES_WOULD_CHANGE';
      if (!isConflict || attempt > 0) throw error;
    }
  }
}
