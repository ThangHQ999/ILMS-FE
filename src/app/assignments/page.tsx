'use client';

import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { AssessmentHubPageView } from '@/features/assignments';

const TeacherLiveProctoringView = dynamic(
  () =>
    import('@/features/assignments').then((mod) => mod.TeacherLiveProctoringView),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-screen items-center justify-center bg-[#F0F4F9] dark:bg-[#131314]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#0B57D0] border-t-transparent dark:border-[#A8C7FA] dark:border-t-transparent" />
          <p className="text-xs font-semibold text-[#444746] dark:text-[#C4C7C5]">
            Đang tải Phòng Giám sát Thi Trực tuyến...
          </p>
        </div>
      </div>
    ),
  }
);

export default function AssignmentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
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

  const tabParam = searchParams.get('tab');
  const isBankTab = tabParam === 'bank' || tabParam === 'question-bank';

  // The question bank has its own page; old `?tab=` links keep their class and course filters.
  useEffect(() => {
    if (!isBankTab) return;
    const query = new URLSearchParams(searchParams.toString());
    query.delete('tab');
    router.replace(`/assignments/question-bank${query.size ? `?${query}` : ''}`);
  }, [isBankTab, router, searchParams]);

  if (isBankTab) return null;
  if (tabParam === 'proctoring' || tabParam === 'proctor') {
    return <TeacherLiveProctoringView userFullName={userFullName} />;
  }

  return <AssessmentHubPageView userFullName={userFullName} />;
}
