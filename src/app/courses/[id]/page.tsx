'use client';

import React, { Suspense, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { CourseDetailPageView } from '@/features/courses';
import { CloSlot } from './CloSlot';
import { KnowledgeGraphSlot } from './KnowledgeGraphSlot';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CourseDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace('/login');
    }
  }, [isLoading, isError, user, router]);

  const userFullName =
    user?.firstName || user?.lastName
      ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
      : '';

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 animate-pulse" />
      }
    >
      <CourseDetailPageView
        courseId={id}
        userFullName={userFullName}
        renderCloTab={(context) => <CloSlot {...context} />}
        renderKnowledgeGraphTab={(context) => <KnowledgeGraphSlot {...context} />}
      />
    </Suspense>
  );
}
