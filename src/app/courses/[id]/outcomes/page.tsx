'use client';

import React, { Suspense, use } from 'react';
import { useTranslations } from 'next-intl';
import { ClassMasteryDashboard } from '@/features/mastery';
import { CourseOutcomesPageView } from '@/features/outcomes';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CourseOutcomesPage({ params }: PageProps) {
  const { id } = use(params);
  const t = useTranslations('mastery.student');

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 animate-pulse" />
      }
    >
      <CourseOutcomesPageView
        courseId={id}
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
