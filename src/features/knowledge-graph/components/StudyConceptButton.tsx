'use client';

import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { getConceptLesson } from '../services/concept-lesson.service';

/** Opens the lesson that teaches a concept. The server picks which one from the reader's progress. */
export function StudyConceptButton({ courseId, conceptCode }: { courseId: string; conceptCode: string }) {
  const t = useTranslations('knowledgeGraph.study');
  const router = useRouter();
  const query = useQuery({
    queryKey: ['knowledge-graph', 'concept-lesson', courseId, conceptCode],
    queryFn: () => getConceptLesson(courseId, conceptCode),
    // Progress changes in the lesson itself, so ask again whenever the card is opened.
    staleTime: 0,
    retry: false,
  });
  const found = query.data?.lessonId;

  return (
    <div className="min-w-0 flex-1 space-y-1">
      <button
        type="button"
        disabled={query.isPending || (!query.isError && !found)}
        onClick={() => {
          if (query.isError) void query.refetch();
          else if (found) router.push(`/courses/${courseId}/lessons/${found}`);
        }}
        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-primary-container px-4 py-2.5 text-xs font-bold text-primary-on-container disabled:cursor-default disabled:opacity-60"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">menu_book</span>
        <span>{query.isPending ? t('finding') : query.isError ? t('retry') : found ? t('study') : t('noLesson')}</span>
      </button>
      {query.data?.lessonTitle && (
        <p className="truncate text-center text-[11px] text-muted-foreground" title={query.data.lessonTitle}>
          {t('target', { title: query.data.lessonTitle, completed: query.data.completed, total: query.data.total })}
        </p>
      )}
    </div>
  );
}
