'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { HISTORY_PAGE_SIZE, masteryKeys, MY_MASTERY_PATH } from '../../constants';
import { useStudentClasses, useStudentCourses } from '../../hooks/useEnrollment';
import { practiceStatusSchema } from '../../schemas/mastery.schema';
import { getPracticeHistory } from '../../services/practice.service';
import { MasteryEmpty, MasteryError, MatrixSkeleton, PRIMARY_ACTION_CLASS } from '../shared/MasteryStates';
import { PracticeHistoryList } from './PracticeHistoryList';
import { ScopeSelect } from './ScopeSelect';

export function PracticeHistoryView() {
  const t = useTranslations('mastery');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const classes = useStudentClasses();
  const group =
    classes.data?.find((item) => item.id === searchParams.get('classId')) ??
    classes.data?.find((item) => !item.isArchived) ??
    classes.data?.[0];
  const classId = group?.id ?? '';
  const courses = useStudentCourses(classId);
  const courseId =
    (courses.data?.find((item) => item.id === searchParams.get('courseId')) ?? courses.data?.[0])?.id ?? '';
  const status = practiceStatusSchema.safeParse(searchParams.get('status')).data ?? null;
  const urlPage = Number(searchParams.get('page'));
  const page = Number.isInteger(urlPage) && urlPage > 1 ? urlPage - 1 : 0;
  const history = useQuery({
    queryKey: masteryKeys.practiceHistory(classId, courseId, status, page),
    queryFn: () => getPracticeHistory({ classId, courseId, status, page, size: HISTORY_PAGE_SIZE }),
    enabled: Boolean(classId && courseId),
    // Keep the rows while paging, never rows of another class or course.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[3] === classId && previousQuery.queryKey[4] === courseId
        ? keepPreviousData(previous)
        : undefined,
  });

  /** `page` is zero-based here and one-based in the URL; any filter change starts at page one. */
  function update(patch: { classId?: string; courseId?: string; status?: string; page?: number }): void {
    const next = new URLSearchParams(window.location.search);
    const values = { classId, courseId, ...patch };
    next.set('classId', values.classId);
    if (values.courseId) next.set('courseId', values.courseId);
    else next.delete('courseId');
    if (patch.status !== undefined) {
      if (patch.status) next.set('status', patch.status);
      else next.delete('status');
    }
    if (patch.page) next.set('page', String(patch.page + 1));
    else next.delete('page');
    window.history.replaceState(null, '', `${pathname}?${next}`);
  }

  const isBeyondLastPage = Boolean(history.data && !history.isFetching && page > 0 && history.data.items.length === 0);
  useEffect(() => {
    if (isBeyondLastPage) update({ page: 0 });
  }, [isBeyondLastPage]);

  const mapHref = classId ? `${MY_MASTERY_PATH}?classId=${classId}&courseId=${courseId}` : MY_MASTERY_PATH;
  const panel = (content: React.ReactNode) => <div className="rounded-3xl bg-surface">{content}</div>;

  function renderBody() {
    if (classes.isPending) return <MatrixSkeleton label={t('states.loading')} />;
    const failed = !classes.data ? classes : courses.isError ? courses : null;
    if (failed) {
      return panel(<MasteryError title={t('errors.loadTitle')} error={failed.error} onRetry={() => void failed.refetch()} />);
    }
    if (!group || (!courses.isPending && !courseId)) {
      return panel(
        <MasteryEmpty
          icon="school"
          title={t(group ? 'student.noCourseTitle' : 'student.noClassTitle')}
          description={t(group ? 'student.noCourseDescription' : 'student.noClassDescription')}
          action={
            <Link className={PRIMARY_ACTION_CLASS} href="/classes">
              {t('student.goClasses')}
            </Link>
          }
        />
      );
    }
    return (
      <PracticeHistoryList
        query={history}
        isFiltered={status !== null}
        mapHref={mapHref}
        onClearFilter={() => update({ status: '' })}
        onPageChange={(next) => update({ page: next })}
      />
    );
  }

  return (
    <section aria-labelledby="practice-history-title" className="space-y-6 text-foreground">
      <header className="space-y-1">
        <Link href={mapHref} className="text-sm font-semibold underline">
          {t('history.back')}
        </Link>
        <h1 id="practice-history-title" className="text-2xl font-semibold">
          {t('history.title')}
        </h1>
      </header>
      {group && (
        <div className="flex flex-wrap gap-3">
          <ScopeSelect
            label={t('student.classLabel')}
            value={classId}
            options={classes.data ?? []}
            onChange={(id) => update({ classId: id, courseId: '' })}
          />
          {courseId && (
            <ScopeSelect
              label={t('student.courseLabel')}
              value={courseId}
              options={courses.data ?? []}
              onChange={(id) => update({ courseId: id })}
            />
          )}
          <ScopeSelect
            label={t('history.status')}
            value={status ?? ''}
            options={[
              { id: '', name: t('history.allStatuses') },
              ...practiceStatusSchema.options.map((item) => ({ id: item, name: t(`history.status${item}`) })),
            ]}
            onChange={(id) => update({ status: id })}
          />
        </div>
      )}
      {renderBody()}
    </section>
  );
}
