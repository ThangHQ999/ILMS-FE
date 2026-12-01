'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

/** Links and QR codes shared as `/classes/join?code=` preserve the join destination across sign-in. */
export default function JoinClassPage() {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (isLoading) return;
    const target = `/classes${window.location.search}`;
    if (isError || !user) {
      router.replace(buildLoginRedirectUrl(target));
    } else {
      router.replace(target);
    }
  }, [isLoading, isError, user, router]);

  return <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19]" />;
}
