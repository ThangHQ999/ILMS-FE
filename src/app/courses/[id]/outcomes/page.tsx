'use client';

import React, { Suspense, use } from 'react';
import { useTranslations } from 'next-intl';
import { useCurrentUser } from '@/features/auth';
import { useCourse } from '@/features/courses';
import { ClassMasteryDashboard } from '@/features/mastery';
import { CourseOutcomesPageView } from '@/features/outcomes';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CourseOutcomesPage({ params }: PageProps) {
  const { id } = use(params);
  const t = useTranslations('mastery.student');
  const { data: user } = useCurrentUser();
  const { course } = useCourse(id);
  const userFullName = [user?.lastName, user?.firstName].filter(Boolean).join(' ');

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 animate-pulse" />
      }
    >
      <CourseOutcomesPageView
        courseId={id}
        courseTitle={course?.name}
        userFullName={userFullName}
        renderHeatmap={({ classId, courseId, courseTitle }) => (
          <ClassMasteryDashboard
            key={classId}
            classId={classId}
            courses={[{ id: courseId, name: courseTitle || t('courseLabel') }]}
          />
        )}
      />
    </Suspense>
  );
}
