'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { DashboardPageView } from '@/features/dashboard';
import { ReviewSlot } from './ReviewSlot';

export default function DashboardPage() {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    // If not authenticated, redirect to login
    if (!isLoading && (isError || !user)) {
      router.replace('/login');
    }
  }, [isLoading, isError, user, router]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <DashboardPageView reviewSlot={<ReviewSlot />} />
    </Suspense>
  );
}
