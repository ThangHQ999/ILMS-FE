'use client';

import { useTranslations } from 'next-intl';
import type { NodeProgress } from '../../model/mastery-overlay';
import { STATE_ICON } from '../scene3d/state-icons';

/** Mastery of one table row. Nothing is shown as 0% unless a score of zero was really measured. */
export function MasteryCell({ progress }: { progress: NodeProgress | undefined }) {
  const t = useTranslations('knowledgeGraph.mastery');
  if (!progress) {
    return (
      <span className="text-muted-foreground" title={t('notMeasured')}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t('notMeasured')}</span>
      </span>
    );
  }

  const isScored = progress.state === 'learning' || progress.state === 'passed' || progress.state === 'mastered';
  const percent = Math.round(progress.percent);
  return (
    <div className="space-y-1">
      {isScored && (
        <div className="flex items-center gap-2">
          <div className="h-2 w-20 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
            <div className="h-full rounded-full bg-primary-container" style={{ width: `${percent}%` }} />
          </div>
          <span className="font-bold text-foreground">{t('score', { percent })}</span>
        </div>
      )}
      <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground">
        {STATE_ICON[progress.state] && (
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{STATE_ICON[progress.state]}</span>
        )}
        {t(`state.${progress.state}`)}
      </span>
    </div>
  );
}
