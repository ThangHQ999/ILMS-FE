'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useDeleteClo, useUpdateClo } from '../hooks/useOutcomes';
import type { Clo } from '../schemas/clo.schema';
import { isValidTarget } from '../utils/clo-target';

interface CloTargetRowProps {
  courseId: string;
  clo: Clo;
  canEdit: boolean;
  onMapConcepts?: (clo: Clo) => void;
}

export function CloTargetRow({ courseId, clo, canEdit, onMapConcepts }: CloTargetRowProps) {
  const t = useTranslations('clo');
  const update = useUpdateClo(courseId, clo.id);
  const remove = useDeleteClo(courseId);
  const saved = clo.targetScore == null ? '' : String(clo.targetScore);
  // Only what the user has typed is kept; otherwise the field follows the saved value.
  const [draft, setDraft] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const value = draft ?? saved;
  const isChanged = draft !== null && draft !== saved;
  const inputId = `clo-target-${clo.id}`;

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl bg-background p-4">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <p className="text-sm font-bold text-foreground">
          {clo.code}
          <span className="ml-2 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {t(`bloom.${clo.bloomLevel}`)}
          </span>
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">{clo.description}</p>
      </div>

      {canEdit ? (
        <form
          className="flex items-center gap-2 text-xs"
          onSubmit={(event) => {
            event.preventDefault();
            if (!isValidTarget(value)) return;
            update.mutate({ targetScore: Number(value) }, { onSuccess: () => setDraft(null) });
          }}
        >
          <label htmlFor={inputId} className="font-semibold text-foreground">{t('passFrom')}</label>
          <input
            id={inputId}
            type="number"
            min={1}
            max={100}
            step="0.5"
            value={value}
            aria-invalid={isChanged && !isValidTarget(value)}
            onChange={(event) => setDraft(event.target.value)}
            className="h-9 w-24 rounded-full bg-secondary px-3 text-foreground"
          />
          <span aria-hidden="true">%</span>
          <button type="submit" disabled={!isChanged || !isValidTarget(value) || update.isPending} className="whitespace-nowrap rounded-full bg-primary-container px-4 py-2 font-bold text-primary-on-container disabled:opacity-40">
            {update.isPending ? t('saving') : t('save')}
          </button>
          {onMapConcepts && (
            <button
              type="button"
              onClick={() => onMapConcepts(clo)}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-secondary px-3.5 py-2 font-semibold text-foreground hover:bg-surface-hover cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">hub</span>
              <span>
                {clo.linkedConceptCount != null
                  ? t('mapConceptsCount', { count: clo.linkedConceptCount })
                  : t('mapConcepts')}
              </span>
            </button>
          )}
          {isConfirming ? (
            <>
              <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(clo.id)} className="whitespace-nowrap rounded-full bg-destructive px-3 py-2 font-semibold text-destructive-foreground">
                {t('confirmDelete')}
              </button>
              <button type="button" onClick={() => setIsConfirming(false)} className="whitespace-nowrap rounded-full px-3 py-2">{t('cancel')}</button>
            </>
          ) : (
            <button type="button" onClick={() => setIsConfirming(true)} aria-label={t('delete', { code: clo.code })} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-hover">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
            </button>
          )}
        </form>
      ) : (
        <p className="whitespace-nowrap text-sm font-bold text-foreground">
          {clo.targetScore == null ? '—' : t('passAt', { score: clo.targetScore })}
        </p>
      )}
    </li>
  );
}
