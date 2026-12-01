'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { FollowedPathCard, ReviewHubCard, ScopeSelect, useStudentClasses, useStudentCourses } from '@/features/mastery';

/** Route-level composition of the mastery review card for the dashboard. */
export function ReviewSlot() {
  const t = useTranslations('dashboard.overview');
  const classes = useStudentClasses();
  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');

  const active = (classes.data ?? []).filter((item) => !item.isArchived);
  const selectedClass = active.find((item) => item.id === classId) ?? active[0];
  const courses = useStudentCourses(selectedClass?.id ?? '');
  const selectedCourse = courses.data?.find((item) => item.id === courseId) ?? courses.data?.[0];

  if (classes.isError || courses.isError) {
    return (
      <p role="alert" className="text-sm">
        {t('loadError')}{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => void (classes.isError ? classes.refetch() : courses.refetch())}
        >
          {t('retry')}
        </button>
      </p>
    );
  }
  if (!selectedClass) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <ScopeSelect label={t('classLabel')} value={selectedClass.id} options={active} onChange={setClassId} />
        {selectedCourse && (
          <ScopeSelect label={t('courseLabel')} value={selectedCourse.id} options={courses.data ?? []} onChange={setCourseId} />
        )}
      </div>
      {selectedCourse && <FollowedPathCard classId={selectedClass.id} courseId={selectedCourse.id} />}
      {selectedCourse && (
        <ReviewHubCard classId={selectedClass.id} courseId={selectedCourse.id} isReadOnly={false} />
      )}
    </div>
  );
}
