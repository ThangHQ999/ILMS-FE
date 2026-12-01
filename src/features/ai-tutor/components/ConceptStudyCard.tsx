'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { getConceptStudy } from '../services/concept-study.service';

/** Offers the lesson that teaches a concept. Shows nothing when there is none, or when it cannot be asked. */
export function ConceptStudyCard({ conceptCode }: { conceptCode: string }) {
  const t = useTranslations('aiTutor');
  const { data } = useQuery({
    queryKey: ['ai-tutor', 'concept-study', conceptCode],
    queryFn: () => getConceptStudy(conceptCode),
    retry: false,
  });
  if (!data?.courseId || !data.lessonId) return null;

  return (
    <aside className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-surface p-4">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{t('studyCardTitle')}</p>
        <p className="truncate font-semibold">{data.lessonTitle}</p>
        <p className="truncate text-xs text-muted-foreground">{data.courseName}</p>
      </div>
      <Link
        href={`/courses/${data.courseId}/lessons/${data.lessonId}`}
        className="rounded-full bg-primary-container px-4 py-2 text-sm font-bold text-primary-on-container"
      >
        {t('studyCardAction')}
      </Link>
    </aside>
  );
}
