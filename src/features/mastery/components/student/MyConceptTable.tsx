'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { StudentConcept } from '../../schemas/mastery.schema';
import { MasteryBadge } from '../shared/MasteryBadge';

interface MyConceptTableProps {
  concepts: StudentConcept[];
  selectedId: string | null;
  onSelect: (conceptId: string) => void;
}

export function MyConceptTable({ concepts, selectedId, onSelect }: MyConceptTableProps) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const hasReview = concepts.some((concept) => concept.nextReviewAt);

  return (
    <div className="overflow-x-auto rounded-3xl bg-surface p-4 shadow-sm dark:shadow-none">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase text-muted-foreground">
          <tr>
            <th scope="col" className="p-3">{t('student.concept')}</th>
            <th scope="col" className="p-3">{t('student.mastery')}</th>
            <th scope="col" className="p-3">{t('student.answers')}</th>
            {hasReview && <th scope="col" className="p-3">{t('student.nextReview')}</th>}
            <th scope="col" className="relative p-3">
              <span className="sr-only">{t('student.details')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {concepts.map((concept) => (
            <tr key={concept.conceptId} className={`hover:bg-surface-hover ${selectedId === concept.conceptId ? 'bg-surface-hover' : ''}`}>
              <th scope="row" className="p-3 font-medium">
                {concept.conceptName}
                {concept.isForgetting && (
                  <span className="block text-xs font-normal text-on-warning-container">
                    {t('teacher.forgetting')}
                  </span>
                )}
              </th>
              <td className="p-3">
                <MasteryBadge status={concept.masteryStatus} percent={concept.masteryPercent} showLabel />
              </td>
              <td className="whitespace-nowrap p-3 tabular-nums">
                {concept.correctCount}/{concept.totalQuestions}
              </td>
              {hasReview && (
                <td className="whitespace-nowrap p-3">
                  {concept.nextReviewAt ? format.dateTime(concept.nextReviewAt) : '—'}
                </td>
              )}
              <td className="p-3 text-right">
                <button
                  type="button"
                  aria-expanded={selectedId === concept.conceptId}
                  aria-label={t('student.detailsOf', { concept: concept.conceptName })}
                  className="whitespace-nowrap rounded-full bg-muted px-3 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => onSelect(concept.conceptId)}
                >
                  {t('student.details')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
