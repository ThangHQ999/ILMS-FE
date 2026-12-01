'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ResetPasswordForm } from './ResetPasswordForm';
import { AuthShell } from './shell/AuthShell';
import { useOwlSignals } from './scene/OwlContext';

function ResetSuccess() {
  const t = useTranslations('auth.resetPasswordPage');
  const errors = useMemo(() => ({}), []);
  useOwlSignals({ isPasswordShown: false, errors, isSuccess: true });

  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
        <CheckCircle2 className="h-9 w-9" />
      </div>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t('successTitle')}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-sky-100/80">{t('successDescription')}</p>
      </div>
      <Link href="/login" className="ilms-auth-primary w-full py-3.5 px-6 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap">
        {t('loginNow')}
      </Link>
    </div>
  );
}

export function ResetPasswordPageView() {
  const t = useTranslations('auth.resetPasswordPage');
  const token = useSearchParams().get('token') || '';
  const [isSuccess, setIsSuccess] = useState(false);

  return (
    <AuthShell>
      {isSuccess ? <ResetSuccess /> : <ResetPasswordForm token={token} onSuccess={() => setIsSuccess(true)} />}
      {!isSuccess && (
        <p className="mt-6 text-center">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline dark:text-sky-200">
            <ArrowLeft className="h-4 w-4" />
            <span>{t('backToLogin')}</span>
          </Link>
        </p>
      )}
    </AuthShell>
  );
}
