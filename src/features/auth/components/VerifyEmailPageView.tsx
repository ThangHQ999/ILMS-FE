'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Loader2, TriangleAlert } from 'lucide-react';
import { verifyEmail } from '../services/auth.service';
import { verificationFailure } from '../utils/auth-errors';
import { ResendVerificationButton } from './ResendVerificationButton';
import { AuthShell } from './shell/AuthShell';
import { useOwlSignals } from './scene/OwlContext';

type Outcome = 'verifying' | 'success' | 'invalid' | 'disabled' | 'unreachable';

function VerifyResult() {
  const t = useTranslations('auth.verification');
  const token = useSearchParams().get('token') ?? '';
  const [email, setEmail] = useState('');
  // Opening a link twice is harmless: the server answers the same way again.
  const check = useQuery({
    queryKey: ['verify-email', token],
    queryFn: () => verifyEmail(token).then(() => true),
    enabled: Boolean(token),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  let outcome: Outcome = 'invalid';
  if (token) {
    if (check.isSuccess) outcome = 'success';
    else if (check.isFetching || check.isPending) outcome = 'verifying';
    else outcome = verificationFailure(check.error);
  }

  const errors = useMemo(() => ({ link: outcome === 'invalid' || outcome === 'disabled' ? outcome : undefined }), [outcome]);
  useOwlSignals({ isPasswordShown: false, errors, isSuccess: outcome === 'success' });

  const Icon = outcome === 'success' ? CheckCircle2 : outcome === 'verifying' ? Loader2 : TriangleAlert;
  const tone =
    outcome === 'success'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
      : outcome === 'verifying'
        ? 'bg-sky-100 text-blue-700 dark:bg-sky-400/15 dark:text-sky-200'
        : 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300';

  return (
    <div className="space-y-5 text-center">
      <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${tone}`}>
        <Icon className={`h-8 w-8 ${outcome === 'verifying' ? 'animate-spin' : ''}`} />
      </div>
      <div role="status">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t(`${outcome}Title`)}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-sky-100/80">{t(`${outcome}Text`)}</p>
      </div>

      {outcome === 'success' && (
        <Link href="/login" className="ilms-auth-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
          {t('goToLogin')}
        </Link>
      )}
      {outcome === 'unreachable' && (
        <button type="button" onClick={() => check.refetch()} className="ilms-auth-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
          {t('retry')}
        </button>
      )}
      {outcome === 'invalid' && (
        <div className="space-y-3 text-left">
          <label htmlFor="verify-email-address" className="block text-sm font-semibold text-slate-800 dark:text-sky-50">
            {t('emailLabel')}
          </label>
          <input
            id="verify-email-address"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="ilms-auth-input h-12 w-full rounded-full px-4 text-sm"
          />
          <ResendVerificationButton email={/^\S+@\S+\.\S+$/.test(email.trim()) ? email.trim() : ''} />
        </div>
      )}
      {outcome !== 'success' && (
        <p>
          <Link href="/login" className="text-sm font-bold text-blue-700 hover:underline dark:text-sky-200 cursor-pointer">
            {t('goToLogin')}
          </Link>
        </p>
      )}
    </div>
  );
}

export function VerifyEmailPageView() {
  return (
    <AuthShell>
      <VerifyResult />
    </AuthShell>
  );
}
