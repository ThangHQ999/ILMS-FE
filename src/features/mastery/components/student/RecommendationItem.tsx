'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { PRACTICE_PATH } from '../../constants';
import type { PracticeMode, Recommendation } from '../../schemas/mastery.schema';
import { PRIMARY_ACTION_CLASS, SECONDARY_ACTION_CLASS } from '../shared/MasteryStates';

const MODES: Record<Recommendation['type'], PracticeMode> = {
  FIX_WRONG: 'FIX_WRONG',
  REVIEW_DUE: 'REVIEW_DUE',
  WEAK_CONCEPT: 'WEAK_CONCEPT',
  EXPLORE_NEW: 'CONCEPT',
};

interface RecommendationItemProps {
  item: Recommendation;
  classId: string;
  isReadOnly: boolean;
  isStarting: boolean;
  onStart: (mode: PracticeMode, conceptIds: string[]) => void;
}

export function RecommendationItem({ item, classId, isReadOnly, isStarting, onStart }: RecommendationItemProps) {
  const t = useTranslations('mastery.review');
  const params = {
    count: item.reasonParams?.count ?? 0,
    days: item.reasonParams?.days ?? 0,
    score: item.reasonParams?.score ?? 0,
  };

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background p-4">
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-semibold uppercase text-muted-foreground">{t(`type${item.type}`)}</p>
        <p className="font-medium">{item.conceptNames.join(', ')}</p>
        <p className="text-xs text-muted-foreground">
          {t(`reason${item.reasonCode}`, params)}
          {item.estimatedQuestions ? ` · ${t('estimated', { count: item.estimatedQuestions })}` : ''}
        </p>
      </div>
      {item.actionType === 'THEORY' ? (
        <Link className={SECONDARY_ACTION_CLASS} href={`/classes/${classId}?tab=materials`}>
          {t('theory')}
        </Link>
      ) : isReadOnly ? null : item.actionType === 'CONTINUE_SESSION' && item.existingSessionId ? (
        <Link className={PRIMARY_ACTION_CLASS} href={`${PRACTICE_PATH}/${item.existingSessionId}`}>
          {t('resume')}
        </Link>
      ) : (
        <button
          type="button"
          className={`${PRIMARY_ACTION_CLASS} disabled:opacity-50`}
          disabled={isStarting}
          onClick={() => onStart(MODES[item.type], item.conceptIds.slice(0, 3))}
        >
          {t('start')}
        </button>
      )}
    </li>
  );
}
