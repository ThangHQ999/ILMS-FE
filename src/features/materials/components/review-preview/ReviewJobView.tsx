'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useConfirm } from '@/components/shared/ConfirmProvider';
import { useDraftAutosave, type DraftAutosave } from '../../hooks/useDraftAutosave';
import { useIngestionJobDetail, useReviewIngestionDraftMutation } from '../../hooks/useIngestionJobs';
import { extractValidationSummary, type IngestionJobDetail, type ValidationIssue } from '../../schemas/ingestion.schema';
import { acknowledgeableIds } from '../../utils/draft-issues';
import { DraftSaveStatus } from '../hub/DraftSaveStatus';
import { claimQuotes, fromGraph, toGraph } from './graph-adapter';
import { ReviewScreen } from './ReviewPreviewView';
import type { ReviewDraft } from './review-state';

type Graph = Record<string, unknown>;

function ServerIssues({ title, issues, tone }: { title: string; issues: ValidationIssue[]; tone: string }) {
  if (issues.length === 0) return null;
  return (
    <section className="space-y-1">
      <h3 className="text-xs font-bold">{title} ({issues.length})</h3>
      <ul className="space-y-1">
        {issues.map((issue, index) => (
          <li key={`${issue.code}-${index}`} className={`rounded-2xl px-3 py-2 text-xs ${tone}`}>
            {issue.code && <span className="font-bold">{issue.code}: </span>}
            {issue.message || issue.reason || ''}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Reviews a real draft: loads the job, saves edits as new revisions and sends the approval. */
export function ReviewJobView({ jobId }: { jobId: string }) {
  const t = useTranslations('materialsHub.reviewPreview');
  const { data: job, isLoading, isError, refetch } = useIngestionJobDetail(jobId);
  const autosave = useDraftAutosave(job, refetch);
  const [reloads, setReloads] = useState(0);
  const backHref = `/materials?jobId=${encodeURIComponent(jobId)}`;

  // The screen keeps its own copy while editing; it starts again only after the teacher reloads the server copy.
  const withReload: DraftAutosave = {
    ...autosave,
    reload: async () => {
      await autosave.reload();
      setReloads((count) => count + 1);
    },
  };

  if (isLoading || (job?.draft && !autosave.draft)) {
    return (
      <div role="status" aria-label={t('loading')} className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (isError || !job || !autosave.draft) {
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-center text-sm text-muted-foreground">
        <p>{isError || !job ? t('loadError') : t('noDraft')}</p>
        <Link href={backHref} className="rounded-full bg-secondary px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-hover">
          {t('back')}
        </Link>
      </div>
    );
  }

  return <LoadedReview key={`${jobId}-${reloads}`} job={job} autosave={withReload} backHref={backHref} />;
}

function LoadedReview({ job, autosave, backHref }: { job: IngestionJobDetail; autosave: DraftAutosave; backHref: string }) {
  const t = useTranslations('materialsHub.reviewPreview');
  const th = useTranslations('materialsHub');
  const confirm = useConfirm();
  const review = useReviewIngestionDraftMutation();
  const [busy, setBusy] = useState(false);

  const [loaded] = useState(() => {
    const stored = autosave.draft!;
    return { graph: stored.graph as Graph, initial: fromGraph(stored.graph as Graph, claimQuotes(stored.source)) };
  });
  const lastSent = useRef(JSON.stringify(toGraph(loaded.initial, loaded.graph)));

  const { setText } = autosave;
  const onEdit = useCallback(
    (draft: ReviewDraft) => {
      const text = JSON.stringify(toGraph(draft, loaded.graph));
      if (text === lastSent.current) return;
      lastSent.current = text;
      setText(text);
    },
    [loaded.graph, setText]
  );

  const stored = autosave.draft!;
  const server = extractValidationSummary(stored);
  const open = autosave.editable && stored.reviewStatus === 'PENDING_REVIEW';

  const publish = async () => {
    setBusy(true);
    try {
      // Approve what is on screen: save first, then judge the saved revision.
      const saved = await autosave.save();
      if (!saved) return;
      const result = extractValidationSummary(saved);
      if (result.blockerIssues.length > 0) {
        toast.error(th('review.blocked', { count: result.blockerIssues.length }));
        return;
      }
      let acknowledgedIssueIds: string[] = [];
      if (result.warningIssues.length > 0) {
        const ok = await confirm({
          title: th('review.warningsTitle'),
          message: th('review.warningsMessage', { count: result.warningIssues.length }),
          variant: 'warning',
          confirmText: th('review.approve'),
          cancelText: th('review.cancel'),
        });
        if (!ok) return;
        acknowledgedIssueIds = acknowledgeableIds(result.warningIssues);
      }
      await review.mutateAsync({
        jobId: job.jobId,
        baseRevisionId: saved.id,
        baseHash: saved.hash,
        decision: 'APPROVED',
        acknowledgedIssueIds,
      });
      toast.success(th('review.done.APPROVED'));
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : th('review.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ReviewScreen
      initial={loaded.initial}
      backHref={backHref}
      subtitle={t('subtitleJob', { title: job.title || job.courseTitle || '' })}
      onEdit={onEdit}
      onPublish={publish}
      unsaved={autosave.isDirty || autosave.isSaving}
      readOnly={!open}
      busy={busy || autosave.isSaving}
      status={open ? <DraftSaveStatus autosave={autosave} /> : <span className="text-xs text-muted-foreground">{t('readOnly')}</span>}
      serverBlockerCount={server.blockerIssues.length}
      serverChecks={
        <div className="space-y-3">
          <ServerIssues title={t('serverBlockers')} issues={server.blockerIssues} tone="bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200" />
          <ServerIssues title={t('serverWarnings')} issues={server.warningIssues} tone="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" />
        </div>
      }
    />
  );
}
