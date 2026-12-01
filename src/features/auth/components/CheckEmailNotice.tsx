'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MailCheck } from 'lucide-react';
import { ResendVerificationButton } from './ResendVerificationButton';

export function CheckEmailNotice({ email, onUseAnother }: { email: string; onUseAnother: () => void }) {
  const t = useTranslations('auth.verification');

  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-blue-700 dark:bg-sky-400/15 dark:text-sky-200">
        <MailCheck className="h-8 w-8" />
      </div>
      <div role="status">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t('checkTitle')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-sky-100/80">{t('checkText')}</p>
        <p className="ilms-auth-chip mt-3 inline-block max-w-full break-all rounded-full px-4 py-1.5 text-sm font-semibold">{email}</p>
        <p className="mt-3 text-xs text-slate-500 dark:text-sky-100/70">{t('spamHint')}</p>
      </div>
      <Link href="/login" className="ilms-auth-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
        {t('goToLogin')}
      </Link>
      <ResendVerificationButton email={email} startsWaiting />
      <button type="button" onClick={onUseAnother} className="text-sm font-bold text-blue-700 hover:underline dark:text-sky-200 cursor-pointer">
        {t('useAnotherEmail')}
      </button>
    </div>
  );
}
