'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { CourseListPageView } from '@/features/courses';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

export default function CoursesPage() {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace(buildLoginRedirectUrl('/courses'));
    }
  }, [isLoading, isError, user, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <CourseListPageView />;
}
