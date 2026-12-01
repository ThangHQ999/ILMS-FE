'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ApiError } from '@/types/common';
import { saveDraftRevision } from '../services/ingestion.service';
import type { IngestionDraft, IngestionJobDetail } from '../schemas/ingestion.schema';
import { toStoredGraph, UnsupportedRelationError } from '../utils/draft-relations';
import { adoptServerDraft, applySavedDraft, fromServerDraft, parseGraphText, type LocalDraft } from '../utils/draft-sync';
import { useSaveDraftRevisionMutation } from './useIngestionJobs';

export interface DraftSaveError {
  conflict: boolean;
  message: string;
}

/** Local editing state of one job's draft, saved automatically until a save fails. */
export function useDraftAutosave(
  job: IngestionJobDetail | undefined,
  refetch: () => Promise<{ data?: IngestionJobDetail }>
) {
  const t = useTranslations('materialsHub.save');
  const { mutateAsync, isPending } = useSaveDraftRevisionMutation();
  const [local, setLocal] = useState<LocalDraft | null>(null);
  const [error, setError] = useState<DraftSaveError | null>(null);

  const jobId = job?.jobId;
  const serverDraft = job?.draft;
  useEffect(() => {
    if (jobId) setLocal((current) => adoptServerDraft(current, jobId, serverDraft));
  }, [jobId, serverDraft]);

  const editable = Boolean(local && job?.status === 'AWAITING_REVIEW');
  const isDirty = Boolean(local && local.text !== local.savedText);
  const isInvalid = Boolean(isDirty && local && !parseGraphText(local.text));

  const setText = useCallback((text: string) => {
    // A conflict needs a reload; any other failure may be what this edit fixes.
    setError((current) => (current?.conflict ? current : null));
    setLocal((current) => (current ? { ...current, text } : current));
  }, []);

  /** Returns the revision that matches what is on screen, or throws. */
  const save = useCallback(async (): Promise<IngestionDraft | null> => {
    if (!local) return null;
    if (local.text === local.savedText) return local.draft;
    const graph = parseGraphText(local.text);
    if (!graph) throw new Error(t('invalidJson'));
    const sentText = local.text;
    try {
      const saved = await mutateAsync({
        jobId: local.jobId,
        baseRevisionId: local.draft.id,
        baseHash: local.draft.hash,
        graph: toStoredGraph(graph),
      });
      setError(null);
      setLocal((current) => (current ? applySavedDraft(current, saved, sentText) : current));
      return saved;
    } catch (failure) {
      const conflict = failure instanceof ApiError && failure.httpStatus === 409;
      const message = conflict
        ? t('conflict')
        : failure instanceof UnsupportedRelationError
          ? t('badRelation', { relation: failure.relation })
          : failure instanceof Error
            ? failure.message
            : t('failed');
      setError({ conflict, message });
      throw new Error(message);
    }
  }, [local, mutateAsync, t]);

  // Stops after a failure: retrying a conflict on a timer would never succeed.
  useEffect(() => {
    if (!editable || !isDirty || isInvalid || isPending || error) return;
    const timer = setTimeout(() => void save().catch(() => {}), 800);
    return () => clearTimeout(timer);
  }, [editable, error, isDirty, isInvalid, isPending, save]);

  // Switching to another document must not drop an edit still waiting for the timer.
  const pending = useRef<{ local: LocalDraft; message: string } | null>(null);
  pending.current = local && editable && isDirty && !error && !isPending ? { local, message: t('failed') } : null;
  useEffect(
    () => () => {
      const last = pending.current;
      const graph = last ? parseGraphText(last.local.text) : null;
      if (!last || !graph) return;
      void (async () =>
        saveDraftRevision(last.local.jobId, {
          baseRevisionId: last.local.draft.id,
          baseHash: last.local.draft.hash,
          graph: toStoredGraph(graph),
        }))().catch(() => toast.error(last.message));
    },
    []
  );

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  /** Drops local edits and takes the server copy. */
  const reload = useCallback(async () => {
    const result = await refetch();
    const next = result.data;
    if (next?.draft) setLocal(fromServerDraft(next.jobId, next.draft));
    setError(null);
  }, [refetch]);

  return {
    draft: local?.draft ?? null,
    text: local?.text ?? '',
    setText,
    editable,
    isDirty,
    isInvalid,
    isSaving: isPending,
    error,
    save,
    retry: () => setError(null),
    reload,
  };
}

export type DraftAutosave = ReturnType<typeof useDraftAutosave>;
