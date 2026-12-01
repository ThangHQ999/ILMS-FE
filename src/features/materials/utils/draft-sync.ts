import type { IngestionDraft } from '../schemas/ingestion.schema';
import { toEditorGraph } from './draft-relations';

export interface LocalDraft {
  jobId: string;
  draft: IngestionDraft;
  text: string;
  savedText: string;
}

export function fromServerDraft(jobId: string, draft: IngestionDraft): LocalDraft {
  const text = JSON.stringify(toEditorGraph(draft.graph ?? {}), null, 2);
  return { jobId, draft, text, savedText: text };
}

/**
 * Decides whether a draft just received from the server replaces the local copy.
 * Unsaved edits are never overwritten: a newer server revision then surfaces as a save conflict.
 */
export function adoptServerDraft(
  local: LocalDraft | null,
  jobId: string,
  server: IngestionDraft | null | undefined
): LocalDraft | null {
  if (!server) return local?.jobId === jobId ? local : null;
  if (!local || local.jobId !== jobId) return fromServerDraft(jobId, server);
  if (local.text !== local.savedText) return local;
  const isNewer = server.revision > local.draft.revision;
  const sameRevisionChanged =
    server.revision === local.draft.revision &&
    (server.hash !== local.draft.hash || server.reviewStatus !== local.draft.reviewStatus);
  return isNewer || sameRevisionChanged ? fromServerDraft(jobId, server) : local;
}

/** Applies a successful save without discarding edits typed while the request was running. */
export function applySavedDraft(local: LocalDraft, saved: IngestionDraft, sentText: string): LocalDraft {
  if (local.text === sentText) return fromServerDraft(local.jobId, saved);
  return { ...local, draft: saved, savedText: sentText };
}

export function parseGraphText(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
