'use client';

import React, { useEffect } from 'react';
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

  const userFullName =
    user?.firstName || user?.lastName
      ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
      : '';

  return <ClassListPageView userFullName={userFullName} />;
}

