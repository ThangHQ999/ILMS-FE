'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { StudentMastery } from '../../schemas/mastery.schema';
import { compareByMastery, getMasteryLevel } from '../../utils/mastery-level';
import { MasteryBadge } from '../shared/MasteryBadge';
import { MasteryRing } from '../shared/MasteryRing';
import { ConceptMasteryDetail } from '../shared/ConceptMasteryDetail';

interface StudentMasteryContentProps {
  data: StudentMastery;
  initialConceptId: string | null;
}

export function StudentMasteryContent({ data, initialConceptId }: StudentMasteryContentProps) {
  const t = useTranslations('mastery.drawer');
  const format = useMasteryFormat();
  const [selectedId, setSelectedId] = useState(initialConceptId);
  const concepts = [...data.concepts].sort(compareByMastery);
  const selected =
    concepts.find((item) => item.conceptId === selectedId) ??
    (selectedId ? undefined : concepts[0]);

  const stats = [
    { label: t('gradedAnswers'), value: data.evidenceCount },
    { label: t('forgettingCount'), value: data.forgettingCount },
    { label: t('dueCount'), value: data.dueCount },
    {
      label: t('classAverage'),
      value: data.classAverageOverall == null ? null : format.percent(data.classAverageOverall),
    },
  ].filter((item) => item.value != null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <div className="space-y-1 text-center">
          <MasteryRing
            status={getMasteryLevel(data.overallMastery, data.engine)}
            percent={data.overallMastery}
          />
          <p className="text-xs text-muted-foreground">{t('overall')}</p>
        </div>
        <dl className="grid flex-1 grid-cols-2 gap-3">
          {stats.map((item) => (
            <div key={item.label} className="rounded-2xl bg-background p-3">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="text-base font-semibold tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {concepts.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('noConcepts')}</p>
      ) : (
        <>
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase text-muted-foreground">{t('concepts')}</h3>
            <ul className="max-h-44 space-y-1 overflow-y-auto p-1">
              {concepts.map((concept) => {
                const isSelected = concept.conceptId === selected?.conceptId;
                return (
                  <li key={concept.conceptId}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(concept.conceptId)}
                      className={`flex w-full items-center justify-between gap-3 rounded-full px-3 py-1.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isSelected ? 'bg-primary-container text-on-primary-container' : 'hover:bg-surface-hover'}`}
                    >
                      <span className="min-w-0 truncate">{concept.conceptName}</span>
                      <MasteryBadge status={concept.masteryStatus} percent={concept.masteryPercent} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {selected ? (
            <ConceptMasteryDetail concept={selected} />
          ) : (
            <p className="text-sm text-muted-foreground">{t('selectConcept')}</p>
          )}
        </>
      )}
    </div>
  );
}
