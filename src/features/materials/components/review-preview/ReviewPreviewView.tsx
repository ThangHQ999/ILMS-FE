'use client';

import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useConfirm } from '@/components/shared/ConfirmProvider';
import { mockDraft } from './mock-graph';
import { newId } from './new-id';
import { blockedConcepts, blockersOf, canPublish, conceptIssues, draftIssues, warningsOf } from './review-checks';
import { IssueList, ReviewConceptPanel } from './ReviewConceptPanel';
import { ReviewGraph } from './ReviewGraph';
import { ReviewRelationsPanel } from './ReviewRelationsPanel';
import { liveDefinition, nextPending, progressOf, reviewReducer, type ReviewDraft, type Status } from './review-state';

type Filter = 'all' | 'pending' | 'attention';
type Tab = 'list' | 'checks' | 'graph';

const STATUS_ICON: Record<Status, { icon: string; tone: string }> = {
  pending: { icon: 'radio_button_unchecked', tone: 'text-muted-foreground' },
  approved: { icon: 'check_circle', tone: 'text-emerald-600 dark:text-emerald-400' },
  flagged: { icon: 'flag', tone: 'text-amber-600 dark:text-amber-400' },
};

/** A try-out of reviewing a draft as a list, on sample data. Nothing is loaded or saved. */
export function ReviewPreviewView({ backHref = '/materials' }: { backHref?: string }) {
  const t = useTranslations('materialsHub.reviewPreview');
  const [initial] = useState(mockDraft);
  return <ReviewScreen initial={initial} backHref={backHref} subtitle={t('sample')} />;
}

export interface ReviewScreenProps {
  initial: ReviewDraft;
  backHref: string;
  subtitle: string;
  /** Called after every change to the draft, never for review marks alone. */
  onEdit?: (draft: ReviewDraft) => void;
  /** Present on a real draft: asks the server to approve it. Without it the button only previews. */
  onPublish?: (draft: ReviewDraft) => void | Promise<void>;
  /** True while there are edits the server has not stored. Defaults to "changed since opening". */
  unsaved?: boolean;
  readOnly?: boolean;
  busy?: boolean;
  /** Shown beside the progress bar, such as the save state. */
  status?: ReactNode;
  /** The server's own findings, shown above the screen's checks. */
  serverChecks?: ReactNode;
  serverBlockerCount?: number;
}

/** The review list itself: the same screen for sample data and for a real draft. */
export function ReviewScreen({
  initial, backHref, subtitle, onEdit, onPublish, unsaved, readOnly = false, busy = false, status, serverChecks, serverBlockerCount = 0,
}: ReviewScreenProps) {
  const t = useTranslations('materialsHub.reviewPreview');
  const router = useRouter();
  const confirm = useConfirm();
  const [draft, dispatch] = useReducer(reviewReducer, initial);

  const edited = useRef(false);
  const send: typeof dispatch = (action) => {
    if (action.type !== 'status' && action.type !== 'approveAll') edited.current = true;
    dispatch(action);
  };
  useEffect(() => {
    if (!edited.current) return;
    edited.current = false;
    onEdit?.(draft);
  }, [draft, onEdit]);
  const [selectedId, setSelectedId] = useState(initial.concepts[0]?.id ?? '');
  const [tab, setTab] = useState<Tab>('list');
  const [filter, setFilter] = useState<Filter>('all');
  const [newConcept, setNewConcept] = useState<{ name: string; topic: string } | null>(null);

  const progress = progressOf(draft);
  const issues = draftIssues(draft);
  const blockers = blockersOf(issues);
  const warnings = warningsOf(issues);
  const blocked = blockedConcepts(draft);
  const isPublishable = canPublish(draft) && serverBlockerCount === 0 && !readOnly && !busy;
  const isDirty = unsaved ?? draft !== initial;
  const selected = draft.concepts.find((concept) => concept.id === selectedId) ?? draft.concepts[0];
  const topics = draft.topics.map((topic) => String(topic.name ?? '')).filter(Boolean);

  // What an "approve all" would pass unseen, and what it would leave because it cannot pass.
  const pending = draft.concepts.filter((concept) => concept.status === 'pending');
  const passable = pending.filter((concept) => !blocked.has(concept.id));
  const unseenWarnings = passable.filter((concept) => warningsOf(conceptIssues(draft, concept)).length > 0).length;

  const approveAndMove = (id: string) => {
    if (blocked.has(id)) return;
    dispatch({ type: 'status', id, status: 'approved' });
    const next = nextPending(draft, id);
    if (next) setSelectedId(next);
  };

  const approveAll = async () => {
    const message = [
      t('approveAllMessage', { count: passable.length }),
      unseenWarnings > 0 ? t('approveAllWarnings', { count: unseenWarnings }) : '',
      pending.length - passable.length > 0 ? t('approveAllBlocked', { count: pending.length - passable.length }) : '',
    ].filter(Boolean).join(' ');
    const ok = await confirm({
      title: t('approveAllTitle'), message, variant: unseenWarnings > 0 ? 'warning' : 'primary',
      confirmText: t('approveAllConfirm'), cancelText: t('cancel'),
    });
    if (ok) dispatch({ type: 'approveAll', skip: blocked });
  };

  const goBack = async () => {
    if (isDirty) {
      const ok = await confirm({
        title: t('leaveTitle'), message: t('leaveMessage'), variant: 'warning', confirmText: t('leave'), cancelText: t('stay'),
      });
      if (!ok) return;
    }
    router.push(backHref);
  };

  // Closing the tab with edits that were not saved asks first.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  // Keyboard review: A approves, J and K move. Never while typing in a field.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (tab !== 'list' || event.ctrlKey || event.metaKey || event.altKey || !selected) return;
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      const at = draft.concepts.findIndex((concept) => concept.id === selected.id);
      const key = event.key.toLowerCase();
      if (key === 'a') approveAndMove(selected.id);
      else if (key === 'j' && draft.concepts[at + 1]) setSelectedId(draft.concepts[at + 1].id);
      else if (key === 'k' && draft.concepts[at - 1]) setSelectedId(draft.concepts[at - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const needsLook = (conceptId: string) => {
    const concept = draft.concepts.find((candidate) => candidate.id === conceptId)!;
    return concept.status === 'flagged' || blocked.has(conceptId) || Boolean(concept.similarTo) || !liveDefinition(concept);
  };
  const shown = draft.concepts.filter((concept) =>
    filter === 'all' ? true : filter === 'pending' ? concept.status === 'pending' : needsLook(concept.id));
  const groups = [...new Set(shown.map((concept) => concept.topic))];

  const createConcept = () => {
    if (!newConcept?.name.trim()) return;
    const id = newId();
    send({ type: 'addConcept', id, name: newConcept.name, topic: newConcept.topic });
    setFilter('all');
    setNewConcept(null);
    setSelectedId(id);
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-2 bg-surface px-4 py-3 shadow-sm sm:px-6">
        <button type="button" onClick={() => void goBack()}
          className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-xs font-bold hover:bg-surface-hover">
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">arrow_back</span>
          {t('back')}
        </button>
        <div className="min-w-0">
          <h1 className="text-base font-bold">{t('title')}</h1>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="min-w-44 flex-1">
          <p className="mb-1 text-xs font-semibold">{t('progress', { done: progress.approved, total: progress.total })}</p>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.approved} className="h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(progress.approved / Math.max(1, progress.total)) * 100}%` }} />
          </div>
        </div>
        <div role="tablist" className="flex gap-1 rounded-full bg-secondary p-1">
          {(['list', 'checks', 'graph'] as const).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${tab === item ? 'bg-primary-container text-primary-on-container' : 'text-muted-foreground'}`}>
              {t(`tab.${item}`)}
              {item === 'checks' && blockers.length + warnings.length > 0 && (
                <span className={`rounded-full px-1.5 text-[11px] ${blockers.length > 0 ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'}`}>{blockers.length + warnings.length}</span>
              )}
            </button>
          ))}
        </div>
        {status}
        {passable.length > 0 && !readOnly && (
          <button type="button" onClick={() => void approveAll()}
            className="rounded-full bg-secondary px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-hover">
            {t('approveAll', { count: passable.length })}
          </button>
        )}
        <button type="button" disabled={!isPublishable} onClick={() => void onPublish?.(draft)}
          title={isPublishable ? undefined : readOnly ? t('readOnly') : blockers.length + serverBlockerCount > 0 ? t('publishBlockedIssues', { count: blockers.length + serverBlockerCount }) : t('publishBlocked')}
          className="rounded-full bg-primary-container px-5 py-2 text-xs font-bold text-primary-on-container disabled:cursor-not-allowed disabled:opacity-40">
          {t('publish')}
        </button>
      </header>

      {tab === 'graph' && (
        <ReviewGraph draft={draft} selectedId={selected?.id} onOpen={(id) => { setSelectedId(id); setTab('list'); }} />
      )}

      {tab === 'checks' && (
        <div className="mx-auto max-w-3xl space-y-3 p-4 sm:px-6">
          <h2 className="text-sm font-bold">{t('checksTitle')}</h2>
          <p className="text-xs text-muted-foreground">{t('checksIntro')}</p>
          {serverChecks}
          {issues.length === 0
            ? <p className="rounded-2xl bg-emerald-100 p-3 text-xs text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">{t('noIssues')}</p>
            : <IssueList issues={[...blockers, ...warnings]} nameOf={(id) => draft.concepts.find((concept) => concept.id === id)?.name ?? ''} onOpen={(id) => { setSelectedId(id); setTab('list'); }} />}
        </div>
      )}

      {tab === 'list' && (
        <div className="grid gap-4 p-4 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)_21rem]">
          <nav aria-label={t('concepts')} className="space-y-3 rounded-3xl bg-surface p-3 shadow-sm lg:self-start">
            <div className="flex flex-wrap gap-1">
              {(['all', 'pending', 'attention'] as const).map((item) => (
                <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === item ? 'bg-info text-info-foreground' : 'bg-secondary text-muted-foreground'}`}>
                  {t(`filter.${item}`)}
                </button>
              ))}
            </div>
            {groups.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">{t('nothingLeft')}</p>}
            {groups.map((topic) => (
              <div key={topic || 'none'}>
                <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{topic || t('noTopic')}</p>
                <ul className="space-y-1">
                  {shown.filter((concept) => concept.topic === topic).map((concept) => (
                    <li key={concept.id}>
                      <button type="button" aria-current={selected?.id === concept.id} onClick={() => setSelectedId(concept.id)}
                        className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm ${selected?.id === concept.id ? 'bg-primary-container text-primary-on-container' : 'hover:bg-surface-hover'}`}>
                        <span aria-label={t(`status.${concept.status}`)} className={`material-symbols-outlined text-[18px] ${STATUS_ICON[concept.status].tone}`}>{STATUS_ICON[concept.status].icon}</span>
                        <span className="min-w-0 flex-1 truncate font-semibold">{concept.name || t('unnamed')}</span>
                        {blocked.has(concept.id) && <span title={t('hasBlockers')} aria-label={t('hasBlockers')} className="material-symbols-outlined text-[16px] text-red-600 dark:text-red-400">error</span>}
                        {concept.similarTo && <span title={t('similarHint')} aria-label={t('similarHint')} className="material-symbols-outlined text-[16px] text-amber-600 dark:text-amber-400">content_copy</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {newConcept ? (
              <form className="space-y-2 rounded-2xl bg-secondary p-3" onSubmit={(event) => { event.preventDefault(); createConcept(); }}>
                <input aria-label={t('newConceptName')} placeholder={t('newConceptName')} value={newConcept.name} autoFocus
                  onChange={(event) => setNewConcept({ ...newConcept, name: event.target.value })}
                  className="w-full rounded-full bg-background px-3 py-1.5 text-sm text-foreground" />
                <select aria-label={t('topic')} value={newConcept.topic} onChange={(event) => setNewConcept({ ...newConcept, topic: event.target.value })}
                  className="w-full rounded-full bg-background px-3 py-1.5 text-sm text-foreground">
                  <option value="">{t('noTopic')}</option>
                  {topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
                </select>
                <div className="flex gap-2">
                  <button type="submit" disabled={!newConcept.name.trim()}
                    className="rounded-full bg-primary-container px-4 py-1.5 text-xs font-bold text-primary-on-container disabled:opacity-40">{t('create')}</button>
                  <button type="button" onClick={() => setNewConcept(null)} className="rounded-full bg-background px-4 py-1.5 text-xs font-bold">{t('cancel')}</button>
                </div>
              </form>
            ) : (
              <button type="button" onClick={() => setNewConcept({ name: '', topic: selected?.topic ?? '' })}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-xs font-bold hover:bg-surface-hover">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">add</span>
                {t('addConcept')}
              </button>
            )}
            <p className="px-2 pt-1 text-[11px] text-muted-foreground">{t('shortcuts')}</p>
          </nav>

          {selected ? (
            // A disabled fieldset turns off every button and field inside it, so a draft that is no longer open for review cannot be edited.
            <fieldset disabled={readOnly} className="contents">
              <ReviewConceptPanel key={selected.id} concept={selected} draft={draft} dispatch={send}
                onApprove={() => approveAndMove(selected.id)} onSelect={setSelectedId} />
              <ReviewRelationsPanel concept={selected} draft={draft} dispatch={send} onSelect={setSelectedId} />
            </fieldset>
          ) : (
            <p className="text-sm text-muted-foreground">{t('empty')}</p>
          )}
        </div>
      )}
    </main>
  );
}
