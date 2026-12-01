'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useConfirm } from '@/components/shared';
import { useDraftAutosave } from '../../hooks/useDraftAutosave';
import { useIngestionJobDetail, useRetryIngestionJobMutation, useReviewIngestionDraftMutation } from '../../hooks/useIngestionJobs';
import { downloadIngestionSourceFile } from '../../services/ingestion.service';
import {
  extractDraftGraphOverview,
  extractValidationSummary,
  isActiveIngestionJobStatus,
  isCompletedIngestionJobStatus,
  type IngestionJobSummary,
  type ReviewDecision,
} from '../../schemas/ingestion.schema';
import { acknowledgeableIds, groupDraftIssues, type DraftNodeRef } from '../../utils/draft-issues';
import { parseGraphText } from '../../utils/draft-sync';
import { DraftEntitiesChecklist } from './DraftEntitiesChecklist';
import { DraftSaveStatus } from './DraftSaveStatus';
import { IssuesTab } from './IssuesTab';
import { JobProgress } from './JobProgress';
import { JobStatusChip } from './JobStatusChip';
import { DraftAiRepairModal } from './modals/DraftAiRepairModal';
import { ReviewBar } from './ReviewBar';

type Tab = 'issues' | 'content' | 'graph';

const BUTTON = 'whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold';
const MENU_ITEM = 'block w-full rounded-full px-4 py-2 text-left text-sm text-foreground hover:bg-surface-hover';

interface JobDetailProps {
  jobId: string;
  summary?: IngestionJobSummary | null;
  onBack: () => void;
}

export function JobDetail({ jobId, summary, onBack }: JobDetailProps) {
  const t = useTranslations('materialsHub');
  const confirm = useConfirm();
  const { data: job, isLoading, isError, refetch } = useIngestionJobDetail(jobId);
  const autosave = useDraftAutosave(job, refetch);
  const review = useReviewIngestionDraftMutation();
  const retry = useRetryIngestionJobMutation();
  const [chosenTab, setTab] = useState<Tab | null>(null);
  const [contentSearch, setContentSearch] = useState('');
  const [isRepairOpen, setIsRepairOpen] = useState(false);
  const [isRawOpen, setIsRawOpen] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);

  const shell = 'flex min-h-[24rem] flex-1 flex-col rounded-3xl bg-surface shadow-sm dark:shadow-none';
  const back = (
    <button type="button" onClick={onBack} className={`${BUTTON} self-start text-muted-foreground hover:bg-surface-hover lg:hidden`}>
      ← {t('detail.back')}
    </button>
  );

  if (isLoading) {
    return (
      <div role="status" aria-label={t('detail.loading')} className={`${shell} gap-4 p-5`}>
        <div className="h-8 w-2/3 animate-pulse rounded-full bg-background" />
        <div className="h-40 animate-pulse rounded-3xl bg-background" />
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div role="alert" className={`${shell} items-center justify-center gap-3 p-8 text-sm text-muted-foreground`}>
        {back}
        <p>{t('detail.error')}</p>
        <button type="button" className={`${BUTTON} bg-primary text-primary-foreground`} onClick={() => void refetch()}>
          {t('retry')}
        </button>
      </div>
    );
  }

  const draft = autosave.draft;
  const title = job.title || summary?.title || t('detail.untitled');
  const courseTitle = job.courseTitle || summary?.courseTitle;
  const courseId = job.courseId || summary?.courseId;
  const materialId = job.materialId || summary?.materialId;
  const validation = extractValidationSummary(draft);
  const graph = parseGraphText(autosave.text);
  const groups = groupDraftIssues(validation.blockerIssues, validation.warningIssues, graph);
  const overview = extractDraftGraphOverview(graph);
  const issueCount = validation.blockerIssues.length + validation.warningIssues.length;
  const tab: Tab = chosenTab ?? (issueCount > 0 ? 'issues' : 'content');
  const isAwaiting = job.status === 'AWAITING_REVIEW';
  const canReview = isAwaiting && draft?.reviewStatus === 'PENDING_REVIEW';
  const graphHref = courseId
    ? `/courses/${courseId}?tab=knowledgeGraph${materialId ? `&materialId=${encodeURIComponent(materialId)}` : ''}`
    : materialId
      ? `/knowledge-graph?materialId=${encodeURIComponent(materialId)}`
      : '/knowledge-graph';

  const decide = async (decision: ReviewDecision, comment: string) => {
    if (!draft) return;
    setIsReviewing(true);
    try {
      // Review what is on screen: save first, then judge the saved revision.
      const saved = await autosave.save();
      if (!saved) return;
      const result = extractValidationSummary(saved);
      let acknowledgedIssueIds: string[] = [];
      if (decision === 'APPROVED') {
        if (result.blockerIssues.length > 0) {
          setTab('issues');
          toast.error(t('review.blocked', { count: result.blockerIssues.length }));
          return;
        }
        if (result.warningIssues.length > 0) {
          const ok = await confirm({
            title: t('review.warningsTitle'),
            message: t('review.warningsMessage', { count: result.warningIssues.length }),
            variant: 'warning',
            confirmText: t('review.approve'),
            cancelText: t('review.cancel'),
          });
          if (!ok) return;
          acknowledgedIssueIds = acknowledgeableIds(result.warningIssues);
        }
      }
      await review.mutateAsync({
        jobId,
        baseRevisionId: saved.id,
        baseHash: saved.hash,
        decision,
        comment,
        acknowledgedIssueIds,
      });
      toast.success(t(`review.done.${decision}`));
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : t('review.failed'));
    } finally {
      setIsReviewing(false);
    }
  };

  const download = async () => {
    if (!materialId) return;
    try {
      await downloadIngestionSourceFile(materialId, jobId, title);
    } catch {
      toast.error(t('detail.downloadFailed'));
    }
  };

  const runRetry = () =>
    retry.mutate(jobId, {
      onSuccess: () => toast.success(t('detail.retried')),
      onError: (failure) => toast.error(failure instanceof Error ? failure.message : t('detail.retryFailed')),
    });

  const showNode = (node: DraftNodeRef) => {
    // Topics are not searchable in the list; they are all shown above the concepts.
    setContentSearch(node.kind === 'topic' ? '' : node.conceptName);
    setTab('content');
  };

  return (
    <article className={`${shell} min-w-0 overflow-hidden`}>
      <header className="shrink-0 space-y-3 px-5 pb-3 pt-4">
        {back}
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-bold text-foreground">{title}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <JobStatusChip status={job.status} />
              {courseTitle && <span>{courseTitle}</span>}
              {autosave.editable && <DraftSaveStatus autosave={autosave} />}
            </div>
          </div>
          {(materialId || draft) && (
            <details className="relative shrink-0">
              <summary aria-label={t('detail.more')} className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full hover:bg-surface-hover">
                <span aria-hidden="true" className="material-symbols-outlined !text-[20px]">
                  more_vert
                </span>
              </summary>
              <div className="absolute right-0 z-20 mt-1 w-56 rounded-3xl bg-popover p-2 shadow-lg">
                {materialId && (
                  <button type="button" className={MENU_ITEM} onClick={() => void download()}>
                    {t('detail.download')}
                  </button>
                )}
                {draft && (
                  <button type="button" className={MENU_ITEM} onClick={() => setIsRawOpen((open) => !open)}>
                    {isRawOpen ? t('detail.hideRaw') : t('detail.showRaw')}
                  </button>
                )}
              </div>
            </details>
          )}
        </div>
        <JobProgress status={job.status} stage={job.stage} />
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-5">
        {job.status === 'FAILED' && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-destructive px-4 py-3 text-sm text-destructive-foreground">
            <span>
              {t('detail.failed')}
              {job.errorCode ? ` (${job.errorCode})` : ''}
            </span>
            <button type="button" disabled={retry.isPending} className={`${BUTTON} bg-surface text-foreground`} onClick={runRetry}>
              {t('detail.runAgain')}
            </button>
          </div>
        )}
        {isActiveIngestionJobStatus(job.status) && (
          <p role="status" className="rounded-3xl bg-info px-4 py-3 text-sm text-info-foreground">
            {t('detail.working')}
          </p>
        )}
        {isCompletedIngestionJobStatus(job.status) && (
          <Link href={graphHref} className={`${BUTTON} inline-block bg-primary text-primary-foreground`}>
            {t('detail.viewGraph')}
          </Link>
        )}
        {isAwaiting && draft && !canReview && (
          <p role="status" className="rounded-3xl bg-warning-container px-4 py-3 text-sm text-on-warning-container">
            {t('review.notPending')}
          </p>
        )}

        {draft && (
          <>
            <div role="tablist" aria-label={t('detail.tabs.label')} className="flex flex-wrap gap-1.5">
              {(['issues', 'content', 'graph'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => {
                    if (key === 'content') setContentSearch('');
                    setTab(key);
                  }}
                  className={`${BUTTON} ${tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-surface-hover'}`}
                >
                  {t(`detail.tabs.${key}`)}
                  {key === 'issues' ? ` ${issueCount}` : key === 'content' ? ` ${overview.entities.length}` : ''}
                </button>
              ))}
            </div>

            {tab === 'issues' && (
              <IssuesTab
                groups={groups}
                notes={[...validation.parserWarnings, ...validation.reviewNotes]}
                onShow={showNode}
                onAiRepair={autosave.editable ? () => setIsRepairOpen(true) : undefined}
              />
            )}
            {tab === 'content' && (
              <DraftEntitiesChecklist
                key={contentSearch}
                initialSearch={contentSearch}
                draft={draft}
                text={autosave.text}
                editable={autosave.editable && !isReviewing}
                onChange={autosave.setText}
              />
            )}
            {tab === 'graph' && (
              <div className="flex flex-col items-center gap-3 rounded-3xl bg-background px-4 py-10 text-center">
                <p className="text-sm text-muted-foreground">
                  {t('detail.graphSummary', {
                    concepts: overview.entities.length,
                    topics: overview.topics.length,
                    relations: overview.relationsCount,
                  })}
                </p>
                <Link href={`/materials/draft-studio?jobId=${jobId}`} className={`${BUTTON} bg-primary text-primary-foreground`}>
                  {autosave.editable ? t('detail.editInStudio') : t('detail.openStudio')}
                </Link>
              </div>
            )}

            {isRawOpen && (
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-3xl bg-background p-4 font-mono text-xs text-foreground">
                {JSON.stringify({ jobId, graph: graph ?? autosave.text, validation: draft.validation ?? {}, source: draft.source }, null, 2)}
              </pre>
            )}
          </>
        )}
      </div>

      {canReview && <ReviewBar blockerCount={validation.blockerIssues.length} isBusy={isReviewing} onDecide={(d, c) => void decide(d, c)} />}

      <DraftAiRepairModal
        isOpen={isRepairOpen}
        onClose={() => setIsRepairOpen(false)}
        courseId={courseId}
        courseTitle={courseTitle ?? t('detail.noCourse')}
        materialTitle={title}
        draftText={autosave.text}
        onApplyRepairedDraft={autosave.setText}
      />
    </article>
  );
}
