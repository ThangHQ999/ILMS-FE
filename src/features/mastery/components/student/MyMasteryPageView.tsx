'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useStudentClasses, useStudentCourses } from '../../hooks/useEnrollment';
import { useStudentMastery } from '../../hooks/useStudentMastery';
import { readMapParams, writeMapParams, type MapParams } from '../../utils/mastery-matrix';
import {
  MasteryEmpty,
  MasteryError,
  MatrixSkeleton,
  PRIMARY_ACTION_CLASS,
} from '../shared/MasteryStates';
import { MyMasteryContent } from './MyMasteryContent';
import { ReviewHubCard } from './ReviewHubCard';
import { ScopeSelect } from './ScopeSelect';

export function MyMasteryPageView({ userId }: { userId: string }) {
  const t = useTranslations('mastery');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = readMapParams(searchParams);
  const classes = useStudentClasses();
  // Default to a running class; the URL wins when it names one of the student's classes.
  const group =
    classes.data?.find((item) => item.id === searchParams.get('classId')) ??
    classes.data?.find((item) => !item.isArchived) ??
    classes.data?.[0];
  const classId = group?.id ?? '';
  const courses = useStudentCourses(classId);
  const courseId =
    (courses.data?.find((item) => item.id === params.courseId) ?? courses.data?.[0])?.id ?? '';
  const mastery = useStudentMastery(classId, userId || null, courseId);

  const update = useCallback(
    (patch: Partial<MapParams>, nextClassId?: string) => {
      const next = new URLSearchParams(writeMapParams(window.location.search, patch));
      if (nextClassId) next.set('classId', nextClassId);
      window.history.replaceState(null, '', `${pathname}?${next}`);
    },
    [pathname]
  );

  const panel = (content: React.ReactNode) => <div className="rounded-3xl bg-surface">{content}</div>;
  const goClasses = (
    <Link className={PRIMARY_ACTION_CLASS} href="/classes">
      {t('student.goClasses')}
    </Link>
  );

  function renderBody() {
    if (classes.isPending) return <MatrixSkeleton label={t('states.loading')} />;
    if (!classes.data) {
      return panel(
        <MasteryError title={t('errors.loadTitle')} error={classes.error} onRetry={() => void classes.refetch()} />
      );
    }
    if (!group) {
      return panel(
        <MasteryEmpty icon="school" title={t('student.noClassTitle')} description={t('student.noClassDescription')} action={goClasses} />
      );
    }
    if (courses.isError) {
      return panel(
        <MasteryError title={t('errors.loadTitle')} error={courses.error} onRetry={() => void courses.refetch()} />
      );
    }
    if (courses.isPending) return <MatrixSkeleton label={t('states.loading')} />;
    if (!courseId) {
      return panel(
        <MasteryEmpty icon="menu_book" title={t('student.noCourseTitle')} description={t('student.noCourseDescription')} action={goClasses} />
      );
    }
    return (
      <>
        <ReviewHubCard key={`${classId}:${courseId}`} classId={classId} courseId={courseId} isReadOnly={group.isArchived} />
        {!mastery.data ? (
          mastery.isError ? (
            panel(<MasteryError title={t('errors.loadTitle')} error={mastery.error} onRetry={() => void mastery.refetch()} />)
          ) : (
            <MatrixSkeleton label={t('states.loading')} />
          )
        ) : mastery.data.concepts.every((concept) => concept.masteryPercent == null) ? (
          panel(
            <MasteryEmpty
              icon="quiz"
              title={t('student.noEvidenceTitle')}
              description={t('student.noEvidenceDescription')}
              action={
                <Link className={PRIMARY_ACTION_CLASS} href={`/classes/${classId}?tab=assignments&courseId=${courseId}`}>
                  {t('student.firstQuiz')}
                </Link>
              }
            />
          )
        ) : (
          <div className={`transition-opacity ${mastery.isFetching ? 'opacity-70' : ''}`}>
            <MyMasteryContent
              key={`${classId}:${courseId}`}
              classId={classId}
              courseId={courseId}
              userId={userId}
              data={mastery.data}
              view={params.view === 'graph' ? 'graph' : 'table'}
              level={params.level}
              onViewChange={(view) => update({ view })}
              onLevelChange={(level) => update({ level })}
            />
          </div>
        )}
      </>
    );
  }

  return (
    <section aria-labelledby="my-mastery-title" className="space-y-6 text-foreground">
      <header className="space-y-1">
        <h1 id="my-mastery-title" className="text-2xl font-semibold">
          {t('student.title')}
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">{t('student.unreleasedNote')}</p>
      </header>
      {group && (
        <div className="flex flex-wrap gap-3">
          <ScopeSelect
            label={t('student.classLabel')}
            value={classId}
            options={classes.data ?? []}
            onChange={(id) => update({ courseId: '', level: 'ALL' }, id)}
          />
          {courseId && (
            <ScopeSelect
              label={t('student.courseLabel')}
              value={courseId}
              options={courses.data ?? []}
              onChange={(id) => update({ courseId: id, level: 'ALL' }, classId)}
            />
          )}
        </div>
      )}
      {group?.isArchived && (
        <p role="status" className="rounded-2xl bg-warning-container px-4 py-2 text-sm text-on-warning-container">
          {t('student.archived')}
        </p>
      )}
      {renderBody()}
    </section>
  );
}
