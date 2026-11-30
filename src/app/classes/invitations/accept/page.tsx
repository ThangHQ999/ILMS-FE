'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { AcceptInvitationView } from '@/features/classes';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

export default function AcceptInvitationPage() {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token')?.trim() ?? '');
  }, []);

  // Signing in must come back here, otherwise the invitation link is lost.
  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace(buildLoginRedirectUrl(`${window.location.pathname}${window.location.search}`));
    }
  }, [isLoading, isError, user, router]);

  if (!user || token === null) return null;

  return <AcceptInvitationView token={token} email={user.email} />;
}
