'use client';

import React, { Suspense, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { ClassDetailPageView } from '@/features/classes';
import { ClassMasteryDashboard } from '@/features/mastery';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ClassDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const cleanId = decodeURIComponent(id || '').trim();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace(buildLoginRedirectUrl(`${window.location.pathname}${window.location.search}`));
    }
  }, [user, isLoading, isError, router]);

  const userFullName =
    user?.firstName || user?.lastName
      ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
      : '';

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19]" />}>
      <ClassDetailPageView
        classId={cleanId}
        userFullName={userFullName}
        renderMasteryTab={(context) => <ClassMasteryDashboard {...context} />}
      />
    </Suspense>
  );
}
