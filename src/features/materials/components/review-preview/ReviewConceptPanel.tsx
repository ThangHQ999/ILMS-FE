'use client';

import { useState, type Dispatch } from 'react';
import { useTranslations } from 'next-intl';
import { useConfirm } from '@/components/shared/ConfirmProvider';
import { blockersOf, conceptIssues, type Issue } from './review-checks';
import { KIND_ICON, FieldsForm, ReviewItemCard, canSave, type Draft } from './ReviewItemCard';
import { newId } from './new-id';
import {
  ITEM_FIELDS, ITEM_KINDS, emptyFields, liveDefinition, liveItems,
  type ItemKind, type ReviewAction, type ReviewConcept, type ReviewDraft,
} from './review-state';

const chip = 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold';

/** The rules a concept breaks, in words, with what to do about each. */
export function IssueList({ issues, onOpen, nameOf }: { issues: Issue[]; onOpen?: (conceptId: string) => void; nameOf?: (conceptId: string) => string }) {
  const t = useTranslations('materialsHub.reviewPreview');
  if (issues.length === 0) return null;
  const words = (issue: Issue) => {
    const params = { ...issue.params };
    if (params.kind) params.kind = t(`kind.${params.kind}`);
    if (params.kind && issue.params?.field) params.field = t(`fields.${issue.params.kind}.${issue.params.field}`);
    return t(`issue.${issue.code}`, params);
  };
  return (
    <ul className="space-y-1.5">
      {issues.map((issue, index) => (
        <li key={`${issue.code}-${index}`} role={issue.severity === 'blocker' ? 'alert' : undefined}
          className={`flex items-start gap-2 rounded-2xl p-3 text-xs ${issue.severity === 'blocker'
            ? 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
            : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'}`}>
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">{issue.severity === 'blocker' ? 'error' : 'warning'}</span>
          <span className="min-w-0 flex-1">
            {onOpen && issue.conceptId && <strong className="mr-1">{nameOf?.(issue.conceptId) || t('issueIn')}:</strong>}
            {words(issue)}
          </span>
          {onOpen && issue.conceptId && (
            <button type="button" onClick={() => onOpen(issue.conceptId!)} className="shrink-0 font-bold underline">{t('open')}</button>
          )}
        </li>
      ))}
    </ul>
  );
}

interface Props {
  concept: ReviewConcept;
  draft: ReviewDraft;
  dispatch: Dispatch<ReviewAction>;
  onApprove: () => void;
  onSelect: (id: string) => void;
}

/** One concept with everything taken for it, each beside the sentence it came from. */
export function ReviewConceptPanel({ concept, draft, dispatch, onApprove, onSelect }: Props) {
  const t = useTranslations('materialsHub.reviewPreview');
  const confirm = useConfirm();
  const [mergeInto, setMergeInto] = useState(concept.similarTo ?? '');
  const [adding, setAdding] = useState<{ kind: ItemKind; draft: Draft } | null>(null);
  const others = draft.concepts.filter((other) => other.id !== concept.id);
  const issues = conceptIssues(draft, concept);
  const blockers = blockersOf(issues);
  const topics = draft.topics.map((topic) => String(topic.name ?? '')).filter(Boolean);
  const hasDefinition = Boolean(liveDefinition(concept));
  const similar = draft.concepts.find((other) => other.id === concept.similarTo);

  const merge = (into: string) => {
    dispatch({ type: 'merge', from: concept.id, into });
    onSelect(into);
  };

  const remove = async () => {
    const inside = liveItems(concept).length;
    if (inside > 0) {
      const ok = await confirm({
        title: t('removeTitle'), message: t('removeMessage', { name: concept.name, count: inside }),
        variant: 'danger', confirmText: t('remove'), cancelText: t('cancel'),
      });
      if (!ok) return;
    }
    dispatch({ type: 'remove', id: concept.id });
  };

  return (
    <section aria-labelledby="review-concept-name" className="space-y-4 rounded-3xl bg-surface p-5 shadow-sm lg:self-start">
      <div>
        <label id="review-concept-name" htmlFor="concept-name" className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {t('conceptName')}
        </label>
        <input id="concept-name" value={concept.name} onChange={(event) => dispatch({ type: 'rename', id: concept.id, name: event.target.value })}
          className="mt-1 w-full rounded-2xl bg-background px-4 py-2 text-xl font-extrabold text-foreground" />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <label htmlFor="concept-topic">{t('topic')}</label>
          <select id="concept-topic" value={concept.topic} onChange={(event) => dispatch({ type: 'setTopic', id: concept.id, topic: event.target.value })}
            className="rounded-full bg-background px-3 py-1 text-xs text-foreground">
            <option value="">{t('noTopic')}</option>
            {topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
          </select>
          <span>· {t(`status.${concept.status}`)}</span>
        </div>
      </div>

      {similar && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-100 p-3 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <span>{t('similar', { name: similar.name })}</span>
          <button type="button" onClick={() => merge(similar.id)} className={`${chip} bg-amber-600 text-white`}>{t('mergeInto', { name: similar.name })}</button>
        </div>
      )}
      <IssueList issues={issues.filter((issue) => issue.code !== 'POSSIBLE_DUPLICATE')} />

      <div role="group" aria-label={t('addToConcept')} className="flex flex-wrap items-center gap-2 rounded-2xl bg-secondary p-3">
        <span className="text-xs font-bold">{t('addToConcept')}</span>
        {ITEM_KINDS.map((kind) => {
          const taken = kind === 'definition' && hasDefinition;
          return (
            <button key={kind} type="button" aria-pressed={adding?.kind === kind} disabled={taken} title={taken ? t('oneDefinition') : undefined}
              onClick={() => setAdding({ kind, draft: { fields: emptyFields(ITEM_FIELDS[kind]), steps: [] } })}
              className={`${chip} ${adding?.kind === kind ? 'bg-primary-container text-primary-on-container' : 'bg-background'} disabled:opacity-40`}>
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">{KIND_ICON[kind]}</span>
              {t(`kind.${kind}`)}
            </button>
          );
        })}
      </div>
      {adding && (
        <div className="space-y-2 rounded-2xl border border-dashed border-border p-3">
          <FieldsForm scope={adding.kind} specs={ITEM_FIELDS[adding.kind]} values={adding.draft.fields} autoFocus
            onChange={(fields) => setAdding({ ...adding, draft: { ...adding.draft, fields } })} />
          <p className="text-xs text-muted-foreground">{t('stepsAfter')}</p>
          <div className="flex gap-2">
            <button type="button" disabled={!canSave(adding.kind, adding.draft)}
              onClick={() => {
                dispatch({ type: 'addItem', id: concept.id, item: { id: newId(), kind: adding.kind, fields: adding.draft.fields } });
                setAdding(null);
              }}
              className={`${chip} bg-primary-container text-primary-on-container disabled:opacity-40`}>{t('add')}</button>
            <button type="button" onClick={() => setAdding(null)} className={`${chip} bg-background`}>{t('cancel')}</button>
          </div>
        </div>
      )}

      {concept.items.length === 0 && <p className="text-xs text-muted-foreground">{t('noItems')}</p>}
      <ul className="space-y-3">
        {concept.items.map((item) => (
          <ReviewItemCard key={item.id} concept={concept} item={item} others={others} dispatch={dispatch} />
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <button type="button" onClick={onApprove} disabled={blockers.length > 0} title={blockers.length > 0 ? t('cannotApprove', { count: blockers.length }) : undefined}
          className={`${chip} bg-emerald-600 text-white disabled:cursor-not-allowed disabled:opacity-40`}>
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">check</span>
          {t('approve')}
        </button>
        <button type="button" onClick={() => dispatch({ type: 'status', id: concept.id, status: 'flagged' })} className={`${chip} bg-secondary`}>
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">flag</span>
          {t('flag')}
        </button>
        <button type="button" onClick={() => void remove()} className={`${chip} text-red-600 dark:text-red-400`}>
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">delete</span>
          {t('remove')}
        </button>
        <span className="ml-auto flex items-center gap-2">
          <select aria-label={t('mergeWith')} value={mergeInto} onChange={(event) => setMergeInto(event.target.value)}
            className="rounded-full bg-background px-3 py-2 text-xs text-foreground">
            <option value="">{t('mergeWith')}</option>
            {others.map((other) => <option key={other.id} value={other.id}>{other.name}</option>)}
          </select>
          <button type="button" disabled={!mergeInto} onClick={() => merge(mergeInto)} className={`${chip} bg-secondary disabled:opacity-40`}>{t('merge')}</button>
        </span>
      </div>
    </section>
  );
}
