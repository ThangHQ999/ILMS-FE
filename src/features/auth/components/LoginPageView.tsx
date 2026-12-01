'use client';

import React, { useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { consumePostLoginRedirect, savePostLoginRedirect } from '@/lib/auth-redirect';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { AuthShell } from './shell/AuthShell';
import { authErrorKey } from '../utils/auth-errors';
import { LoginForm } from './LoginForm';

function LoginParamsBanner() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const tAuth = useTranslations('auth');
  const tVerification = useTranslations('auth.verification');

  if (!error) return null;
  const knownKey = authErrorKey(error);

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
        {knownKey
          ? tVerification(knownKey)
          : isOAuthCancelledOrFailed
          ? tAuth('oauthFailed')
          : `Thông báo xác thực: ${decodeURIComponent(error)}`}
      </span>
    </div>
  );
}

export function LoginPageView() {
  const router = useRouter();
  const { data: user, isSuccess } = useCurrentUser();
  const isLoginActiveRef = useRef(false);

  useEffect(() => {
    const rawRedirect = new URLSearchParams(window.location.search).get('redirect');
    if (rawRedirect) {
      savePostLoginRedirect(rawRedirect);
    }
    if (isSuccess && user && !isLoginActiveRef.current) {
      router.replace(consumePostLoginRedirect('/dashboard', rawRedirect));
    }
  }, [isSuccess, user, router]);

  return (
    <AuthShell>
      <Suspense fallback={null}>
        <LoginParamsBanner />
      </Suspense>
      <LoginForm
        onLoginStart={() => {
          isLoginActiveRef.current = true;
        }}
        onLoginFailed={() => {
          isLoginActiveRef.current = false;
        }}
      />
    </AuthShell>
  );
}
