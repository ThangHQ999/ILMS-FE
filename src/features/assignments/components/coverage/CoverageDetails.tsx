'use client';

import { useTranslations } from 'next-intl';
import type { ConceptCoverage } from '../../schemas/coverage.schema';
import { ConfirmConceptButton } from './ConfirmConceptButton';

export function CoverageDetails({ coverage }: { coverage: ConceptCoverage }) {
  const t = useTranslations('mastery.coverage');
  const { unmappedQuestions, lowConfidence, totalQuestions } = coverage;

  return (
    <div className="space-y-3 text-sm">
      {unmappedQuestions.length === 0 ? (
        <p>{t('complete', { total: totalQuestions })}</p>
      ) : (
        <>
          <p className="font-medium">
            {t('unmapped', { unmapped: unmappedQuestions.length, total: totalQuestions })}
          </p>
          <ul className="max-h-40 space-y-1 overflow-y-auto">
            {unmappedQuestions.map((question, index) => (
              <li key={question.quizQuestionId ?? question.bankQuestionId ?? index} className="rounded-2xl bg-background px-3 py-2">
                <span className="block break-words">{question.preview}</span>
                <span className="block text-xs text-muted-foreground">{t(`reason${question.reason}`)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {lowConfidence.length > 0 && (
        <>
          <p className="font-medium">{t('lowConfidence', { count: lowConfidence.length })}</p>
          <ul className="flex flex-wrap gap-1.5">
            {lowConfidence.map((item) => (
              <li
                key={`${item.bankQuestionId}/${item.conceptId}`}
                className="inline-flex items-center gap-2 rounded-full bg-warning-container py-1 pl-3 pr-1 text-xs text-on-warning-container"
              >
                {item.conceptName}
                <ConfirmConceptButton questionId={item.bankQuestionId} conceptId={item.conceptId} name={item.conceptName} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
