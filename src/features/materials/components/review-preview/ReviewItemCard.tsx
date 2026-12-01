'use client';

import { useState, type Dispatch } from 'react';
import { useTranslations } from 'next-intl';
import { newId } from './new-id';
import {
  HAS_STEPS, ITEM_FIELDS, STEP_FIELDS, emptyFields, liveItems,
  type FieldSpec, type ItemKind, type ReviewAction, type ReviewConcept, type ReviewItem, type ReviewStep,
} from './review-state';

export const KIND_ICON: Record<ItemKind, string> = {
  definition: 'menu_book', example: 'lightbulb', argument: 'forum', process: 'account_tree', exercise: 'edit_note',
};
const area = 'w-full rounded-2xl bg-background px-3 py-2 text-sm text-foreground';
const chip = 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold';
const small = 'rounded-full px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-surface-hover disabled:opacity-30';

/** The inputs for the fields of one node; `scope` picks the wording. */
export function FieldsForm({ scope, idPrefix = scope, specs, values, onChange, autoFocus = false }: {
  scope: string; idPrefix?: string; specs: FieldSpec[]; values: Record<string, string>; onChange: (values: Record<string, string>) => void; autoFocus?: boolean;
}) {
  const t = useTranslations('materialsHub.reviewPreview');
  return (
    <div className="space-y-2">
      {specs.map((spec, index) => {
        const id = `${idPrefix}-${spec.key}`;
        const label = t(`fields.${scope}.${spec.key}`) + (spec.required ? ' *' : '') + (spec.lines ? ` (${t('onePerLine')})` : '');
        const set = (value: string) => onChange({ ...values, [spec.key]: value });
        return (
          <div key={spec.key}>
            <label htmlFor={id} className="block text-xs font-semibold text-muted-foreground">{label}</label>
            {spec.multiline ? (
              <textarea id={id} rows={spec.lines ? 2 : 3} value={values[spec.key] ?? ''} className={area} autoFocus={autoFocus && index === 0}
                onChange={(event) => set(event.target.value)} />
            ) : (
              <input id={id} value={values[spec.key] ?? ''} className={area} autoFocus={autoFocus && index === 0}
                onChange={(event) => set(event.target.value)} />
            )}
          </div>
        );
      })}
    </div>
  );
}

const isFilled = (specs: FieldSpec[], values: Record<string, string>) =>
  specs.every((spec) => !spec.required || (values[spec.key] ?? '').trim());

/** What the reviewer has typed for one item, steps included, until it is saved. */
export interface Draft {
  fields: Record<string, string>;
  steps: ReviewStep[];
  link?: string;
}

export const draftOf = (item: ReviewItem): Draft => ({ fields: { ...item.fields }, steps: item.steps.map((step) => ({ ...step, fields: { ...step.fields } })), link: item.link });
export const canSave = (kind: ItemKind, draft: Draft) =>
  isFilled(ITEM_FIELDS[kind], draft.fields) && draft.steps.every((step) => isFilled(STEP_FIELDS[kind] ?? [], step.fields));

/** The editor of one item: its fields, and for a process or exercise its steps, in order. */
export function ItemEditor({ kind, draft, onChange, processes, onSave, onCancel }: {
  kind: ItemKind; draft: Draft; onChange: (draft: Draft) => void; processes: ReviewItem[]; onSave: () => void; onCancel: () => void;
}) {
  const t = useTranslations('materialsHub.reviewPreview');
  const stepSpecs = STEP_FIELDS[kind] ?? [];
  const setStep = (at: number, step: ReviewStep) => onChange({ ...draft, steps: draft.steps.map((old, index) => (index === at ? step : old)) });
  const move = (at: number, by: -1 | 1) => {
    const steps = [...draft.steps];
    [steps[at], steps[at + by]] = [steps[at + by], steps[at]];
    onChange({ ...draft, steps });
  };

  return (
    <div className="space-y-3">
      <FieldsForm scope={kind} specs={ITEM_FIELDS[kind]} values={draft.fields} onChange={(fields) => onChange({ ...draft, fields })} autoFocus />

      {kind === 'exercise' && (
        <div>
          <label htmlFor="exercise-link" className="block text-xs font-semibold text-muted-foreground">{t('linkedProcess')}</label>
          <select id="exercise-link" value={draft.link ?? ''} onChange={(event) => onChange({ ...draft, link: event.target.value || undefined })}
            className="rounded-full bg-background px-3 py-1.5 text-xs text-foreground">
            <option value="">{t('noLinkedProcess')}</option>
            {processes.map((process) => <option key={process.id} value={process.id}>{process.fields.name}</option>)}
          </select>
        </div>
      )}

      {HAS_STEPS(kind) && (
        <div className="space-y-2">
          <p className="text-xs font-bold">{t(`steps.${kind}`)} ({draft.steps.length})</p>
          <ol className="space-y-2">
            {draft.steps.map((step, at) => (
              <li key={step.id} className="rounded-2xl bg-background p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{t('stepNumber', { number: at + 1 })}</span>
                  <span className="flex gap-1">
                    <button type="button" aria-label={t('stepUp')} disabled={at === 0} onClick={() => move(at, -1)} className={small}>
                      <span aria-hidden="true" className="material-symbols-outlined text-[16px]">arrow_upward</span>
                    </button>
                    <button type="button" aria-label={t('stepDown')} disabled={at === draft.steps.length - 1} onClick={() => move(at, 1)} className={small}>
                      <span aria-hidden="true" className="material-symbols-outlined text-[16px]">arrow_downward</span>
                    </button>
                    <button type="button" aria-label={t('stepRemove')} onClick={() => onChange({ ...draft, steps: draft.steps.filter((_, index) => index !== at) })}
                      className={`${small} text-red-600 dark:text-red-400`}>
                      <span aria-hidden="true" className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </span>
                </div>
                <FieldsForm scope={`${kind}Step`} idPrefix={`${kind}-step${at}`} specs={stepSpecs} values={step.fields} onChange={(fields) => setStep(at, { ...step, fields })} />
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => onChange({ ...draft, steps: [...draft.steps, { id: newId(), fields: emptyFields(stepSpecs) }] })}
            className={`${chip} bg-background`}>
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">add</span>
            {t(`addStep.${kind}`)}
          </button>
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" disabled={!canSave(kind, draft)} onClick={onSave}
          className={`${chip} bg-primary-container text-primary-on-container disabled:opacity-40`}>{t('save')}</button>
        <button type="button" onClick={onCancel} className={`${chip} bg-background`}>{t('cancel')}</button>
      </div>
    </div>
  );
}

/** One item of a concept: what was taken, the sentence it came from, and what can be done to it. */
export function ReviewItemCard({ concept, item, others, dispatch }: {
  concept: ReviewConcept; item: ReviewItem; others: ReviewConcept[]; dispatch: Dispatch<ReviewAction>;
}) {
  const t = useTranslations('materialsHub.reviewPreview');
  const [draft, setDraft] = useState<Draft | null>(null);
  const processes = liveItems(concept).filter((other) => other.kind === 'process');
  const linked = processes.find((process) => process.id === item.link);
  const stepSpecs = STEP_FIELDS[item.kind] ?? [];

  const edit = (withNewStep = false) => {
    const base = draftOf(item);
    setDraft(withNewStep ? { ...base, steps: [...base.steps, { id: newId(), fields: emptyFields(stepSpecs) }] } : base);
  };

  return (
    <li className={`rounded-2xl bg-secondary p-4 ${item.isDropped ? 'opacity-50' : ''}`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">{KIND_ICON[item.kind]}</span>
          {t(`kind.${item.kind}`)}
        </span>
        <span className="flex flex-wrap items-center gap-1">
          {item.edited && <span className="rounded-full bg-info px-2 py-0.5 text-[11px] font-semibold text-info-foreground">{t('edited')}</span>}
          {!item.isDropped && !draft && HAS_STEPS(item.kind) && (
            <button type="button" onClick={() => edit(true)} className={`${small} inline-flex items-center gap-1`}>
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">add</span>
              {t(`addStep.${item.kind}`)}
            </button>
          )}
          {!item.isDropped && !draft && others.length > 0 && (
            <select aria-label={t('moveTo')} value="" className="rounded-full bg-background px-2 py-1 text-xs text-muted-foreground"
              onChange={(event) => { if (event.target.value) dispatch({ type: 'moveItem', from: concept.id, itemId: item.id, to: event.target.value }); }}>
              <option value="">{t('moveTo')}</option>
              {others.map((other) => <option key={other.id} value={other.id}>{other.name}</option>)}
            </select>
          )}
          {!item.isDropped && !draft && (
            <button type="button" onClick={() => edit()} className={`${small} inline-flex items-center gap-1`}>
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">edit</span>
              {t('edit')}
            </button>
          )}
          <button type="button" aria-pressed={item.isDropped ?? false} onClick={() => { setDraft(null); dispatch({ type: 'toggleItem', id: concept.id, itemId: item.id }); }} className={small}>
            {t(item.isDropped ? 'restore' : 'drop')}
          </button>
        </span>
      </div>

      {draft ? (
        <ItemEditor kind={item.kind} draft={draft} onChange={setDraft} processes={processes.filter((process) => process.id !== item.id)}
          onCancel={() => setDraft(null)}
          onSave={() => {
            dispatch({ type: 'replaceItem', id: concept.id, itemId: item.id, fields: draft.fields, steps: draft.steps, link: draft.link });
            setDraft(null);
          }} />
      ) : (
        <div className={item.isDropped ? 'line-through' : ''}>
          <dl className="space-y-1 text-sm leading-relaxed">
            {ITEM_FIELDS[item.kind].map((spec) => {
              const value = (item.fields[spec.key] ?? '').trim();
              if (!value) return null;
              return (
                <div key={spec.key}>
                  <dt className="inline text-xs font-semibold text-muted-foreground">{t(`fields.${item.kind}.${spec.key}`)}: </dt>
                  <dd className={`inline ${spec.key === 'code_snippet' ? 'font-mono text-xs' : ''}`}>{spec.lines ? value.split('\n').join(' · ') : value}</dd>
                </div>
              );
            })}
          </dl>
          {linked && <p className="mt-1 text-xs text-muted-foreground">{t('linkedProcess')}: <strong>{linked.fields.name}</strong></p>}
          {item.steps.length > 0 && (
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
              {item.steps.map((step) => (
                <li key={step.id}>
                  {step.fields.action}
                  {stepSpecs.filter((spec) => spec.key !== 'action' && (step.fields[spec.key] ?? '').trim()).map((spec) => (
                    <span key={spec.key} className="block text-xs text-muted-foreground">{t(`fields.${item.kind}Step.${spec.key}`)}: {step.fields[spec.key]}</span>
                  ))}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {item.source ? (
        <blockquote className="mt-2 border-l-4 border-border pl-3 text-xs italic text-muted-foreground">“{item.source}”</blockquote>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">{t('addedByYou')}</p>
      )}
    </li>
  );
}
