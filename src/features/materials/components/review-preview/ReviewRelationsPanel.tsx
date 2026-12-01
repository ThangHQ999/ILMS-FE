'use client';

import { useState, type Dispatch } from 'react';
import { useTranslations } from 'next-intl';
import { newId } from './new-id';
import { prerequisiteCycle } from './review-checks';
import { RELATION_TYPES, type RelationType, type ReviewAction, type ReviewConcept, type ReviewDraft } from './review-state';

interface Props {
  concept: ReviewConcept;
  draft: ReviewDraft;
  dispatch: Dispatch<ReviewAction>;
  onSelect: (id: string) => void;
}

const field = 'rounded-full bg-background px-3 py-1.5 text-xs text-foreground';

/** Relations written as sentences, so a wrong direction reads as wrong. */
export function ReviewRelationsPanel({ concept, draft, dispatch, onSelect }: Props) {
  const t = useTranslations('materialsHub.reviewPreview');
  const [target, setTarget] = useState('');
  const [type, setType] = useState<RelationType>('REQUIRES');
  const nameOf = (id: string) => draft.concepts.find((other) => other.id === id)?.name ?? '';
  const related = draft.relations.filter((r) => r.from === concept.id || r.to === concept.id);
  const cycle = prerequisiteCycle(draft);

  const end = (id: string) =>
    id === concept.id ? (
      <strong>{nameOf(id)}</strong>
    ) : (
      <button type="button" onClick={() => onSelect(id)} className="font-bold underline decoration-dotted underline-offset-4">{nameOf(id)}</button>
    );

  return (
    <aside aria-label={t('relations')} className="space-y-3 rounded-3xl bg-surface p-4 shadow-sm lg:self-start">
      <h2 className="text-sm font-bold">{t('relations')} ({related.length})</h2>
      {cycle && (
        <p role="alert" className="rounded-2xl bg-red-100 p-3 text-xs text-red-900 dark:bg-red-950 dark:text-red-200">{t('issue.CYCLE', { path: cycle.join(' → ') })}</p>
      )}
      {related.length === 0 && <p className="text-xs text-muted-foreground">{t('noRelations')}</p>}
      <ul className="space-y-2">
        {related.map((relation) => (
          <li key={relation.id} className="rounded-2xl bg-secondary p-3">
            <p className="text-sm leading-relaxed">
              {end(relation.from)} <span className="text-muted-foreground">{t(`relation.${relation.type}`)}</span> {end(relation.to)}
            </p>
            {relation.source && <p className="mt-1 text-xs italic text-muted-foreground">“{relation.source}”</p>}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => dispatch({ type: 'reverse', relationId: relation.id })} className={`${field} inline-flex items-center gap-1 font-semibold`}>
                <span aria-hidden="true" className="material-symbols-outlined text-[14px]">swap_horiz</span>
                {t('reverse')}
              </button>
              <select aria-label={t('relationType')} value={relation.type} className={field}
                onChange={(event) => dispatch({ type: 'retype', relationId: relation.id, relationType: event.target.value as RelationType })}>
                {RELATION_TYPES.map((item) => <option key={item} value={item}>{t(`relation.${item}`)}</option>)}
              </select>
              <button type="button" aria-label={t('removeRelation')} title={t('removeRelation')}
                onClick={() => dispatch({ type: 'removeRelation', relationId: relation.id })}
                className="ml-auto rounded-full p-1 text-red-600 dark:text-red-400">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-2 border-t border-border pt-3">
        <p className="text-xs font-bold">{t('addRelation')}</p>
        <p className="text-xs">{concept.name}</p>
        <select aria-label={t('relationType')} value={type} onChange={(event) => setType(event.target.value as RelationType)} className={`${field} w-full`}>
          {RELATION_TYPES.map((item) => <option key={item} value={item}>{t(`relation.${item}`)}</option>)}
        </select>
        <select aria-label={t('otherConcept')} value={target} onChange={(event) => setTarget(event.target.value)} className={`${field} w-full`}>
          <option value="">{t('otherConcept')}</option>
          {draft.concepts.filter((other) => other.id !== concept.id).map((other) => <option key={other.id} value={other.id}>{other.name}</option>)}
        </select>
        <button type="button" disabled={!target}
          onClick={() => { dispatch({ type: 'addRelation', relationId: newId(), from: concept.id, to: target, relationType: type }); setTarget(''); }}
          className="w-full rounded-full bg-primary-container px-4 py-2 text-xs font-bold text-primary-on-container disabled:opacity-40">
          {t('add')}
        </button>
      </div>
    </aside>
  );
}
