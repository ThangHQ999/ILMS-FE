'use client';

import React, { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { EditClassPageView } from '@/features/classes';

export default function EditClassPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();
  const classId = params?.id ?? '';

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.push(`/login?redirect=/classes/${encodeURIComponent(classId)}/edit`);
    }
  }, [user, isLoading, isError, router, classId]);

  const userFullName =
    user?.firstName || user?.lastName
      ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
      : undefined;

  return <EditClassPageView classId={classId} userFullName={userFullName} />;
}
