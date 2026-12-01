'use client';

import React, { useCallback, useEffect, useRef, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { AtmosphericHorizonBackdrop } from '@/components/shared/AtmosphericHorizonBackdrop';
import {
  authKeys,
  authErrorKey,
  exchangeOAuthCode,
  getMe,
  LoginSuccessOverlay,
  OAuthProvider,
  type UserProfile,
} from '@/features/auth';
import { consumePostLoginRedirect } from '@/lib/auth-redirect';

interface OAuthCelebrationState {
  user: UserProfile;
  targetPath: string;
}

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const tAuth = useTranslations('auth');
  const tCallback = useTranslations('auth.callback');
  const [statusKey, setStatusKey] = useState<'initSession' | 'verifyingOAuth' | 'verifyingSession'>('initSession');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<OAuthCelebrationState | null>(null);
  const hasNavigatedRef = useRef(false);

  const completeRedirect = useCallback(() => {
    if (!celebration || hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    router.replace(celebration.targetPath);
  }, [celebration, router]);

  useEffect(() => {
    let isSubscribed = true;
    let errorTimer: ReturnType<typeof setTimeout> | undefined;

    async function handleCallback() {
      const errorParam = searchParams.get('error') || searchParams.get('error_description');
      if (errorParam) {
        if (isSubscribed) {
          const key = authErrorKey(errorParam);
          setErrorMessage(key ? tAuth(`verification.${key}`) : errorParam);
          errorTimer = setTimeout(() => {
            router.replace(`/login?error=${encodeURIComponent(errorParam)}`);
          }, 2000);
        }
        return;
      }

      const code = searchParams.get('code');
      const provider = (searchParams.get('provider') || 'google') as OAuthProvider;

      try {
        let user: UserProfile;
        if (code) {
          if (isSubscribed) setStatusKey('verifyingOAuth');
          user = await exchangeOAuthCode(provider, code);
        } else {
          // If no code, check if session cookie is already valid
          if (isSubscribed) setStatusKey('verifyingSession');
          user = await getMe();
        }

        queryClient.setQueryData(authKeys.me(), user);
        try {
          localStorage.setItem('ilms_user', JSON.stringify(user));
        } catch {
          // ignore storage error
        }

        if (isSubscribed) {
          const targetPath = consumePostLoginRedirect('/dashboard');
          router.prefetch(targetPath);
          setCelebration({ user, targetPath });
        }
      } catch (err: unknown) {
        console.error('[OAuthCallback] Auth failed:', err);
        if (isSubscribed) {
          setErrorMessage(tCallback('failedDescription'));
          errorTimer = setTimeout(() => {
            router.replace('/login?error=oauth_failed');
          }, 2500);
        }
      }
    }

    handleCallback();

    return () => {
      isSubscribed = false;
      if (errorTimer) {
        clearTimeout(errorTimer);
      }
    };
  }, [searchParams, router, queryClient, tAuth, tCallback]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 text-slate-900 dark:text-[#EEF6FF]">
      <AtmosphericHorizonBackdrop scrollProgress={0} />

      {!celebration && (
        <div className="ilms-world-glass relative z-10 max-w-md w-full rounded-[2rem] p-8 flex flex-col items-center text-center">
          {errorMessage ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-[#FAD2CF] dark:bg-[#3C1919] text-[#B3261E] dark:text-[#F28B82] flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-[32px]">error</span>
              </div>
              <h2 className="text-lg font-bold mb-2">{tCallback('failedTitle')}</h2>
              <p className="text-xs text-slate-600 dark:text-sky-100/80 leading-relaxed mb-4">
                {errorMessage}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-sky-200/70">
                {tCallback('redirectingToLogin')}
              </p>
            </>
          ) : (
            <>
              <div className="relative mb-6">
                <div className="w-16 h-16 rounded-full border-4 border-[#D3E3FD] dark:border-[#162B4D] border-t-[#0B57D0] dark:border-t-[#A8C7FA] animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#0B57D0] dark:text-[#A8C7FA] text-[24px] animate-pulse">
                    lock_open
                  </span>
                </div>
              </div>
              <h2 className="text-base font-bold mb-1.5">{tCallback(statusKey)}</h2>
              <p className="text-xs text-slate-600 dark:text-sky-100/80 leading-relaxed">
                {tCallback('subtitle')}
              </p>
            </>
          )}
        </div>
      )}

      {celebration && (
        <LoginSuccessOverlay
          user={celebration.user}
          targetPath={celebration.targetPath}
          onComplete={completeRedirect}
          skipIntroDelay
        />
      )}
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
          <AtmosphericHorizonBackdrop scrollProgress={0} />
          <div className="relative z-10 h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent dark:border-cyan-400 dark:border-t-transparent" />
        </div>
      }
    >
      <OAuthCallbackContent />
    </Suspense>
  );
}
