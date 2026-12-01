'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { consumePostLoginRedirect, savePostLoginRedirect } from '@/lib/auth-redirect';
import { AuthShell } from './shell/AuthShell';
import { RegisterForm } from './RegisterForm';

function RegisterParamsBanner() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const tAuth = useTranslations('auth');

  if (!error) return null;

  const isOAuthCancelledOrFailed = [
    'oauth_failed',
    'oauth_cancelled',
    'access_denied',
    'cancelled',
    'user_cancelled',
  ].includes(error);

  return (
    <div role="alert" className="w-full mb-4 px-5 py-3 rounded-2xl bg-[#FCEBA4] dark:bg-[#3C2A1E] text-[#725200] dark:text-[#FFB784] text-xs font-medium flex items-center gap-2.5 animate-fade-in border-none shadow-none">
      <span className="material-symbols-outlined text-[18px] text-[#725200] dark:text-[#FFB784] shrink-0">
        warning
      </span>
      <span>
        {isOAuthCancelledOrFailed
          ? tAuth('oauthFailed')
          : `Thông báo xác thực: ${decodeURIComponent(error)}`}
      </span>
    </div>
  );
}

export function RegisterPageView() {
  const router = useRouter();
  const { data: user, isSuccess } = useCurrentUser();

  useEffect(() => {
    const rawRedirect = new URLSearchParams(window.location.search).get('redirect');
    if (rawRedirect) {
      savePostLoginRedirect(rawRedirect);
    }
    if (isSuccess && user) {
      router.replace(consumePostLoginRedirect('/dashboard', rawRedirect));
    }
  }, [isSuccess, user, router]);

  return (
    <AuthShell>
      <Suspense fallback={null}>
        <RegisterParamsBanner />
      </Suspense>
      <RegisterForm />
    </AuthShell>
  );
}
