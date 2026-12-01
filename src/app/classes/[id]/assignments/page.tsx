'use client';

import React, { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCurrentUser } from '@/features/auth';
import { StudentAssignmentsPageView } from '@/features/assignments';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ClassAssignmentsPage({ params }: PageProps) {
  const t = useTranslations('assignments.routeErrors');
  const router = useRouter();
  const { id } = use(params);
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace(buildLoginRedirectUrl(`${window.location.pathname}${window.location.search}`));
    }
  }, [user, isLoading, isError, router]);

  const userFullName =
    user?.firstName || user?.lastName
      ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
      : t('defaultStudentName');

  return <StudentAssignmentsPageView classId={id} userFullName={userFullName} />;
}
