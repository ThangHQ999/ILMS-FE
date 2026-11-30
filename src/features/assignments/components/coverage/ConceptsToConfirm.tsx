'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { LOW_CONFIDENCE } from '../../schemas/coverage.schema';
import type { ConceptMapping } from '../../schemas/question-bank.schema';
import { getConceptMappingRows } from '../../services/coverage.service';
import { ConfirmConceptButton } from './ConfirmConceptButton';

function isCandidate(concept: ConceptMapping): boolean {
  return concept.source === 'AI' && concept.confidence != null && concept.confidence < LOW_CONFIDENCE;
}

/** "Needs confirmation" tags of a bank question, minus the ones a teacher already confirmed. */
export function ConceptsToConfirm({ questionId, concepts }: { questionId: string; concepts: ConceptMapping[] }) {
  const t = useTranslations('mastery.coverage');
  const candidates = concepts.filter(isCandidate);
  const rows = useQuery({
    queryKey: ['concept-mapping-rows', questionId],
    queryFn: () => getConceptMappingRows(questionId),
    enabled: candidates.length > 0,
    staleTime: 60_000,
  });
  if (!rows.data) return null;
  const pending = candidates.filter((concept) =>
    rows.data.some((row) => row.conceptId === concept.conceptId && !row.reviewedAt)
  );
  if (pending.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {pending.map((concept) => (
        <li
          key={concept.conceptId}
          className="inline-flex items-center gap-2 rounded-full bg-warning-container py-1 pl-3 pr-1 text-xs text-on-warning-container"
        >
          <span>
            {concept.name} · {t('needsConfirm')}
          </span>
          <ConfirmConceptButton questionId={questionId} conceptId={concept.conceptId} name={concept.name} />
        </li>
      ))}
    </ul>
  );
}
