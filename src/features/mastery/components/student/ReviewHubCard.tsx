'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PRACTICE_PATH } from '../../constants';
import { useTranslations } from 'next-intl';
import { useRecommendations, useStartPractice } from '../../hooks/useReview';
import { RecommendationItem } from './RecommendationItem';

const TOP = 3;

interface ReviewHubCardProps {
  classId: string;
  courseId: string;
  isReadOnly: boolean;
}

export function ReviewHubCard({ classId, courseId, isReadOnly }: ReviewHubCardProps) {
  const t = useTranslations('mastery');
  const query = useRecommendations(classId, courseId);
  const start = useStartPractice();
  const [isExpanded, setIsExpanded] = useState(false);
  const items = [...(query.data?.items ?? [])].sort((a, b) => b.priority - a.priority);

  return (
    <section aria-labelledby="review-hub-title" className="space-y-3 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="review-hub-title" className="text-base font-semibold">
          {t('review.title')}
        </h2>
        <Link
          className="whitespace-nowrap rounded-full text-sm font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href={`${PRACTICE_PATH}?classId=${classId}&courseId=${courseId}`}
        >
          {t('history.link')}
        </Link>
      </div>
      {query.isPending ? (
        <span role="status" aria-label={t('states.loading')} className="block h-16 animate-pulse rounded-2xl bg-muted" />
      ) : !query.data ? (
        <p role="alert" className="text-sm">
          {t('errors.loadTitle')}{' '}
          <button type="button" className="font-semibold underline" onClick={() => void query.refetch()}>
            {t('errors.retry')}
          </button>
        </p>
      ) : !query.data.enabled ? (
        <p className="text-sm text-muted-foreground">{t('review.disabled')}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('review.empty')}</p>
      ) : (
        <>
          <ul className={`space-y-2 ${query.isFetching ? 'opacity-70' : ''}`}>
            {(isExpanded ? items : items.slice(0, TOP)).map((item) => (
              <RecommendationItem
                key={item.id}
                item={item}
                classId={classId}
                isReadOnly={isReadOnly}
                isStarting={start.isPending}
                onStart={(mode, conceptIds) => start.mutate({ classId, courseId, mode, conceptIds })}
              />
            ))}
          </ul>
          {items.length > TOP && (
            <button type="button" className="text-sm font-semibold underline" onClick={() => setIsExpanded(!isExpanded)}>
              {isExpanded ? t('review.showTop') : t('review.showAll', { count: items.length })}
            </button>
          )}
        </>
      )}
    </section>
  );
}
