'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { getCourseConcepts, getLessonConcepts, saveLessonConcepts } from '../../services/lesson-concept.service';

const chip = 'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold';

/** Which knowledge concepts this lesson teaches; whoever teaches the course can change them. */
export function LessonConceptsBar({
  courseId,
  lessonId,
  isStudentView = false,
}: {
  courseId: string;
  lessonId: string;
  /** A teacher looking at the lesson the way a student would. */
  isStudentView?: boolean;
}) {
  const t = useTranslations('courses.lessonConcepts');
  const queryClient = useQueryClient();
  const key = ['courses', 'lesson-concepts', lessonId] as const;
  const query = useQuery({ queryKey: key, queryFn: () => getLessonConcepts(lessonId), enabled: Boolean(lessonId), retry: false });
  const [picked, setPicked] = useState<{ lessonId: string; codes: Set<string> } | null>(null);
  const [search, setSearch] = useState('');
  // An unsaved choice is kept while previewing and comes back with the editor.
  const isEditing = !isStudentView && picked?.lessonId === lessonId;
  const catalog = useQuery({
    queryKey: ['courses', 'concept-catalog', courseId],
    queryFn: () => getCourseConcepts(courseId),
    enabled: isEditing && Boolean(courseId),
    retry: false,
  });
  const save = useMutation({
    mutationFn: (codes: string[]) => saveLessonConcepts(lessonId, codes),
    onSuccess: (data) => {
      queryClient.setQueryData(key, data);
      setPicked(null);
      toast.success(t('saved'));
    },
    onError: () => {
      toast.error(t('saveError'));
    },
  });

  // Older servers do not have the endpoint; the lesson then simply shows without this bar.
  const data = query.data;
  const canEdit = Boolean(data?.canEdit) && !isStudentView;
  if (!data || (!canEdit && data.concepts.length === 0)) return null;

  const needle = search.trim().toLocaleLowerCase();
  const options = (catalog.data ?? []).filter((item) => item.label.toLocaleLowerCase().includes(needle));
  const toggle = (code: string) => {
    if (!picked) return;
    const codes = new Set(picked.codes);
    if (codes.has(code)) codes.delete(code);
    else codes.add(code);
    setPicked({ lessonId, codes });
  };

  return (
    <section aria-labelledby="lesson-concepts-title" className="mb-5 space-y-3 rounded-3xl bg-surface p-5 shadow-sm dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="lesson-concepts-title" className="flex items-center gap-2 text-sm font-bold text-foreground">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">hub</span>
          {t('title')}
        </h2>
        {canEdit && !isEditing && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setPicked({ lessonId, codes: new Set(data.concepts.map((item) => item.code)) });
            }}
            className={`${chip} bg-info text-info-foreground`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">edit</span>
            {t('edit')}
          </button>
        )}
      </div>

      {!isEditing && (
        data.concepts.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t('empty')}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {data.concepts.map((item) => (
              <li key={item.code}>
                <Link
                  href={`/knowledge-graph?${new URLSearchParams({ courseId, concept: item.code })}`}
                  className={`${chip} bg-secondary text-foreground hover:bg-surface-hover`}
                >
                  {item.label ?? t('missing')}
                </Link>
              </li>
            ))}
          </ul>
        )
      )}

      {isEditing && (
        <div className="space-y-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('search')}
            aria-label={t('search')}
            className="w-full rounded-full bg-background px-4 py-2 text-sm text-foreground"
          />
          {catalog.isPending && <p role="status" className="text-xs text-muted-foreground">{t('loading')}</p>}
          {catalog.isError && (
            <p role="alert" className="text-xs">
              {t('catalogError')}{' '}
              <button type="button" className="font-semibold underline" onClick={() => void catalog.refetch()}>{t('retry')}</button>
            </p>
          )}
          {catalog.data && catalog.data.length === 0 && <p className="text-xs text-muted-foreground">{t('noGraph')}</p>}
          <ul className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
            {options.map((item) => {
              const isPicked = picked.codes.has(item.code);
              return (
                <li key={item.code}>
                  <button
                    type="button"
                    aria-pressed={isPicked}
                    onClick={() => toggle(item.code)}
                    className={`${chip} ${isPicked ? 'bg-primary-container text-primary-on-container' : 'bg-secondary text-foreground'}`}
                  >
                    {isPicked && <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check</span>}
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{t('picked', { count: picked.codes.size })}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPicked(null)} className={`${chip} bg-secondary text-foreground`}>{t('cancel')}</button>
              <button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate([...picked.codes])}
                className={`${chip} bg-primary-container text-primary-on-container disabled:opacity-50`}
              >
                {save.isPending ? t('saving') : t('save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
