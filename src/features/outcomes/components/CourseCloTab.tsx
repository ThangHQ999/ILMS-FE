'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useClos } from '../hooks/useOutcomes';
import { useSetAllCloTargets } from '../hooks/useCloTargets';
import { isValidTarget } from '../utils/clo-target';
import type { Clo } from '../schemas/clo.schema';
import { CloConceptMappingDrawer } from './CloConceptMappingDrawer';
import { CloCreateForm } from './CloCreateForm';
import { CloTargetRow } from './CloTargetRow';

interface CourseCloTabProps {
  courseId: string;
  /** Admin, course owner or teacher of the course. The server enforces it; this only shows the tools. */
  canEdit: boolean;
}

/** The learning outcomes of a course and the score from which each one counts as met. */
export function CourseCloTab({ courseId, canEdit }: CourseCloTabProps) {
  const t = useTranslations('clo');
  const clos = useClos(courseId);
  const setAll = useSetAllCloTargets(courseId);
  const [common, setCommon] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [mappingClo, setMappingClo] = useState<Clo | null>(null);

  const items = [...(clos.data ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
  // A server without this field cannot save it, so nothing is offered for editing.
  const supportsTargets = items.length === 0 || items.some((clo) => clo.targetScore != null);

  if (clos.isLoading) {
    return <div role="status" aria-label={t('loading')} className="h-48 animate-pulse rounded-3xl bg-surface" />;
  }
  if (clos.isError) {
    return (
      <div role="alert" className="space-y-3 rounded-3xl bg-surface p-8 text-center">
        <p className="text-sm text-muted-foreground">{t('loadError')}</p>
        <button type="button" onClick={() => void clos.refetch()} className="rounded-full bg-primary-container px-5 py-2 text-xs font-bold text-primary-on-container">
          {t('retry')}
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="clo-tab-title" className="space-y-4 rounded-3xl bg-surface p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="clo-tab-title" className="text-lg font-bold text-foreground">{t('title')}</h2>
          <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
            {canEdit ? t('teacherHint') : t('studentHint')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/courses/${courseId}/outcomes`} className="whitespace-nowrap rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface-hover">
            {t('openMatrix')}
          </Link>
          {canEdit && (
            <button type="button" aria-expanded={isAdding} onClick={() => setIsAdding((open) => !open)} className="whitespace-nowrap rounded-full bg-primary-container px-4 py-2 text-xs font-bold text-primary-on-container">
              {t('add')}
            </button>
          )}
        </div>
      </div>

      {canEdit && !supportsTargets && (
        <p role="status" className="rounded-2xl bg-warning-container px-4 py-2 text-xs text-warning-on-container">{t('serverTooOld')}</p>
      )}

      {canEdit && isAdding && <CloCreateForm courseId={courseId} nextOrder={items.length + 1} onDone={() => setIsAdding(false)} />}

      {canEdit && supportsTargets && items.length > 1 && (
        <form
          className="flex flex-wrap items-center gap-2 text-xs"
          onSubmit={(event) => {
            event.preventDefault();
            if (!isValidTarget(common)) return;
            setAll.mutate({ ids: items.map((clo) => clo.id), targetScore: Number(common) }, { onSuccess: () => setCommon('') });
          }}
        >
          <label htmlFor="clo-common-target" className="font-semibold text-foreground">{t('setAll')}</label>
          <input
            id="clo-common-target"
            type="number"
            min={1}
            max={100}
            step="0.5"
            value={common}
            onChange={(event) => setCommon(event.target.value)}
            className="h-9 w-24 rounded-full bg-secondary px-3 text-foreground"
          />
          <button type="submit" disabled={!isValidTarget(common) || setAll.isPending} className="whitespace-nowrap rounded-full bg-secondary px-4 py-2 font-semibold text-foreground hover:bg-surface-hover disabled:opacity-50">
            {setAll.isPending ? t('saving') : t('apply')}
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t('empty')}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((clo) => (
            <CloTargetRow
              key={clo.id}
              courseId={courseId}
              clo={clo}
              canEdit={canEdit && supportsTargets}
              onMapConcepts={setMappingClo}
            />
          ))}
        </ul>
      )}

      {canEdit && (
        <CloConceptMappingDrawer
          courseId={courseId}
          clo={mappingClo}
          isOpen={Boolean(mappingClo)}
          onClose={() => setMappingClo(null)}
        />
      )}
    </section>
  );
}
