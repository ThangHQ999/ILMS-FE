'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { canStartPractising, PASS_MARK, type ConceptProgress, type MasteryConcept } from '../../model/unlock-rules';
import { PrerequisiteEditor, type PrerequisiteEditorProps } from './PrerequisiteEditor';

interface ConceptProgressPanelProps {
  concept: MasteryConcept;
  progress: ConceptProgress;
  blockers: MasteryConcept[];
  /** Absent for people who are not learning the course. */
  onPractice?: (conceptId: string) => void;
  isStartingPractice: boolean;
  /** Present for learners. */
  onShowPath?: (conceptId: string) => void;
  onSelect: (conceptId: string) => void;
  /** Present for people who may change what comes first. */
  editor?: PrerequisiteEditorProps;
}

/** Compact: it sits inside the concept's detail card, above its definition. */
export function ConceptProgressPanel({
  concept, progress, blockers, onPractice, isStartingPractice, onShowPath, onSelect, editor,
}: ConceptProgressPanelProps) {
  const t = useTranslations('knowledgeGraph.mastery');
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const percent = concept.percent == null ? null : Math.round(concept.percent);
  // A score means the learner has met its questions, so practice may still find some.
  const canPractice =
    Boolean(onPractice) && progress.state !== 'locked' && (canStartPractising(concept) || percent != null);

  return (
    <section aria-label={t('title')} className="shrink-0 space-y-2 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-xs text-muted-foreground">
          <span className="font-bold text-foreground">{t('title')}</span>
          {' · '}
          {t(`state.${progress.state}`)}
          {progress.needsReview && ` · ${t('needsReview')}`}
        </p>
        <span className="whitespace-nowrap text-xs font-bold text-foreground">
          {percent == null ? t('noScore') : t('score', { percent })}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={t('progressLabel')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? 0}
        title={t('passMark', { mark: PASS_MARK })}
        className="relative h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div className="h-full rounded-full bg-primary-container" style={{ width: `${percent ?? 0}%` }} />
        <div aria-hidden="true" className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `${PASS_MARK}%` }} />
      </div>

      {blockers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-foreground">{t('unlockBy')}</span>
          {blockers.map((blocker) => (
            <button
              key={blocker.id}
              type="button"
              onClick={() => onSelect(blocker.id)}
              className="max-w-full truncate rounded-full bg-secondary px-3 py-1 text-foreground hover:bg-surface-hover"
            >
              {blocker.label} · {t('score', { percent: Math.round(blocker.percent ?? 0) })}
            </button>
          ))}
        </div>
      )}

      {!canStartPractising(concept) && (
        <p className="text-[11px] text-muted-foreground">
          {t(concept.hasQuestions === false ? 'noQuestionsHint' : 'practiceOffHint')}
          {editor && concept.hasQuestions !== false && (
            <>
              {' '}
              <Link href="/question-bank" className="font-semibold underline">{t('openQuestionBank')}</Link>
            </>
          )}
        </p>
      )}

      {(canPractice || editor || onShowPath) && (
        <div className="flex flex-wrap items-center gap-2">
          {onShowPath && (
            <button
              type="button"
              onClick={() => onShowPath(concept.id)}
              className="flex items-center gap-1 whitespace-nowrap rounded-full bg-info px-3 py-1.5 text-xs font-bold text-info-foreground"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">route</span>
              {t('showPath')}
            </button>
          )}
          {canPractice && (
            <button
              type="button"
              disabled={isStartingPractice}
              onClick={() => onPractice?.(concept.id)}
              className="whitespace-nowrap rounded-full bg-primary-container px-4 py-1.5 text-xs font-bold text-primary-on-container disabled:opacity-50"
            >
              {isStartingPractice ? t('startingPractice') : t('practice')}
            </button>
          )}
          {editor && (
            <button
              type="button"
              aria-expanded={isEditorOpen}
              onClick={() => setIsEditorOpen((open) => !open)}
              className="flex items-center gap-1 whitespace-nowrap rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-hover"
            >
              {t('prerequisitesTitle')} ({editor.current.length})
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {isEditorOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>
          )}
        </div>
      )}

      {editor && isEditorOpen && (
        <div className="max-h-40 overflow-y-auto">
          <PrerequisiteEditor key={concept.id} {...editor} />
        </div>
      )}
    </section>
  );
}
