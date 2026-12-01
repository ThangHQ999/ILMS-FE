'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCourseClassGradebook } from '../../hooks/useClasswork';
import { GradesByAssessment, GradesByStudent, OwnGrades } from './GradebookViews';

interface CourseClassGradebookProps {
  classId: string;
  courseId: string;
  canManage: boolean;
}

export function CourseClassGradebook({ classId, courseId, canManage }: CourseClassGradebookProps) {
  const t = useTranslations('classworkFlow');
  const [page, setPage] = useState(0);
  const [view, setView] = useState<'student' | 'assessment'>('student');
  const [assessmentId, setAssessmentId] = useState('');
  const [search, setSearch] = useState('');
  const query = useCourseClassGradebook(classId, courseId, canManage, page);
  const book = query.data;
  const hasGrades = Boolean(book?.assessments.length && book.students.items.length);
  const needle = search.trim().toLocaleLowerCase();
  const students = book?.students.items.filter((item) => item.studentName.toLocaleLowerCase().includes(needle)) ?? [];

  return (
    <section className="flex min-w-0 flex-col gap-4" aria-busy={query.isFetching}>
      <h2 className="text-xl font-semibold">{t('gradebook')}</h2>
      {query.isPending && <div className="h-36 animate-pulse rounded-3xl bg-surface" role="status"><span className="sr-only">{t('loading')}</span></div>}
      {query.isError && (
        <div className="rounded-3xl bg-surface p-6" role="alert">
          <p>{t('loadError')}</p>
          <button type="button" className="mt-2 rounded-full bg-primary-container px-4 py-2 text-on-primary-container" onClick={() => void query.refetch()}>{t('retry')}</button>
        </div>
      )}
      {book && (!book.assessments.length || !book.students.items.length) && <p className="rounded-3xl bg-surface p-6">{t('emptyGradebook')}</p>}
      {book && hasGrades && !canManage && (
        <OwnGrades classId={classId} assessments={book.assessments} student={book.students.items[0]} />
      )}
      {book && hasGrades && canManage && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-full bg-slate-100 dark:bg-slate-800 p-1" role="group" aria-label={t('book.viewLabel')}>
              {(['student', 'assessment'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold cursor-pointer ${view === key ? 'bg-[#0059bb] text-white' : 'text-slate-700 dark:text-slate-300'}`}
                >
                  {t(key === 'student' ? 'book.byStudent' : 'book.byAssessment')}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('book.search')}
              aria-label={t('book.search')}
              className="w-full sm:w-64 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm"
            />
          </div>
          {book.students.totalPages > 1 && <p className="text-xs text-slate-500 dark:text-slate-400">{t('book.pageOnly')}</p>}
          {students.length === 0 ? (
            <p className="rounded-3xl bg-white dark:bg-[#1E1F20] p-6 text-sm">{t('book.noMatch')}</p>
          ) : view === 'student' ? (
            <GradesByStudent classId={classId} assessments={book.assessments} students={students} />
          ) : (
            <GradesByAssessment
              classId={classId}
              assessments={book.assessments}
              students={students}
              selectedId={assessmentId}
              onSelect={setAssessmentId}
            />
          )}
        </>
      )}
      {book && canManage && book.students.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
          <button type="button" onClick={() => setPage(page - 1)} disabled={page === 0 || query.isFetching} className="rounded-full bg-surface px-4 py-2 disabled:opacity-40">{t('previous')}</button>
          <span>{t('page', { page: page + 1, total: book.students.totalPages })}</span>
          <button type="button" onClick={() => setPage(page + 1)} disabled={book.students.isLast || query.isFetching} className="rounded-full bg-surface px-4 py-2 disabled:opacity-40">{t('next')}</button>
        </div>
      )}
    </section>
  );
}
