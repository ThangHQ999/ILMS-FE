'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { ClassListPageView } from '@/features/classes';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

export default function ClassesPage() {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace(buildLoginRedirectUrl(`${window.location.pathname}${window.location.search}`));
    }
  }, [isLoading, isError, user, router]);

  if (isLoading || isError || !user) {
    return <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19]" />;
  }

  const userFullName =
    user.firstName || user.lastName
      ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
      : '';

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19]" />}>
      <ClassListPageView userFullName={userFullName} />
    </Suspense>
  );
}
