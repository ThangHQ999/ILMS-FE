'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { EditCoursePageView } from '@/features/courses';

export default function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) router.replace('/login');
  }, [isLoading, isError, user, router]);

  const userFullName = [user?.lastName, user?.firstName].filter(Boolean).join(' ');
  return <EditCoursePageView courseId={id} userFullName={userFullName} />;
}
