'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useFollowedPath } from '../../hooks/useLearningPath';

/** Where the student stands on the path they follow; nothing when they follow none. */
export function FollowedPathCard({ classId, courseId }: { classId: string; courseId: string }) {
  const t = useTranslations('mastery.followedPath');
  const { data } = useFollowedPath(classId, courseId);
  const goal = data?.goal;
  if (!goal) return null;

  const nodes = data.path?.nodes ?? [];
  const target = nodes.find((node) => node.conceptId === goal.targetConceptId);
  const open = nodes.filter((node) => node.state !== 'MASTERED').length;
  const due = nodes.filter((node) => node.reviewDue).length;
  const query = new URLSearchParams({ courseId, classId, path: goal.targetConceptId });

  return (
    <section
      aria-label={t('title')}
      className={`space-y-2 rounded-3xl p-5 ${due > 0 ? 'bg-warning-container text-on-warning-container' : 'bg-info text-info-foreground'}`}
    >
      <h2 className="break-words text-base font-semibold">
        {target ? t('titleFor', { name: target.label }) : t('title')}
      </h2>
      <p className="text-sm">
        {!data.path ? t('targetGone') : due > 0 ? t('due', { count: due }) : open === 0 ? t('done') : t('open', { count: open })}
      </p>
      <Link href={`/knowledge-graph?${query}`} className="inline-block rounded-full bg-surface px-4 py-2 text-sm font-semibold text-foreground">
        {t('view')}
      </Link>
    </section>
  );
}
