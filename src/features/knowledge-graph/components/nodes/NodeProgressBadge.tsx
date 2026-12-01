'use client';

import { useTranslations } from 'next-intl';
import type { NodeProgress } from '../../model/mastery-overlay';
import { STATE_ICON } from '../scene3d/state-icons';

export type NodeBadgeProgress = NodeProgress;

const TONE: Record<NodeProgress['state'], string> = {
  locked: 'bg-muted text-muted-foreground',
  ready: 'bg-primary-container text-primary-on-container',
  learning: 'bg-warning-container text-warning-on-container',
  passed: 'bg-success-container text-success-on-container',
  mastered: 'bg-success-container text-success-on-container',
  noQuestions: 'bg-muted text-muted-foreground',
};

/** Mastery state on a flat node: icon and words, never colour alone. */
export function NodeProgressBadge({ progress }: { progress: NodeBadgeProgress }) {
  const t = useTranslations('knowledgeGraph.mastery');
  const isScored = progress.state === 'learning' || progress.state === 'passed' || progress.state === 'mastered';
  return (
    <span
      className={`absolute right-2 z-10 flex items-center gap-1 whitespace-nowrap rounded-full font-bold shadow-sm ${
        progress.path ? '-top-5 px-3 py-1 text-sm' : '-top-3 px-2 py-0.5 text-[10px]'
      } ${TONE[progress.state]}`}
    >
      {STATE_ICON[progress.state] && (
        <span className="material-symbols-outlined text-[12px]" aria-hidden="true">{STATE_ICON[progress.state]}</span>
      )}
      {progress.path ? (
        `${progress.path.step}. ${progress.path.score == null ? '–' : Math.round(progress.path.score)}/${Math.round(progress.path.standard)}`
      ) : (
        <>
          {t(`state.${progress.state}`)}
          {isScored && ` · ${t('score', { percent: Math.round(progress.percent) })}`}
        </>
      )}
    </span>
  );
}
