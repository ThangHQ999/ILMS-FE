'use client';

import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { resendVerification } from '../services/auth.service';

// The server ignores a second request within this time, so the button waits as long.
const WAIT_SECONDS = 60;

interface ResendVerificationButtonProps {
  email: string;
  /** True right after a mail went out, as after signing up. */
  startsWaiting?: boolean;
}

export function ResendVerificationButton({ email, startsWaiting = false }: ResendVerificationButtonProps) {
  const t = useTranslations('auth.verification');
  const [seconds, setSeconds] = useState(startsWaiting ? WAIT_SECONDS : 0);
  const resend = useMutation({ mutationFn: resendVerification, onSuccess: () => setSeconds(WAIT_SECONDS) });

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  return (
    <div className="space-y-2 text-center">
      <button
        type="button"
        onClick={() => resend.mutate(email)}
        disabled={!email || seconds > 0 || resend.isPending}
        className="ilms-auth-chip flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {resend.isPending ? t('sending') : seconds > 0 ? t('resendIn', { seconds }) : t('resend')}
      </button>
      {resend.isSuccess && (
        <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">
          {t('resent')}
        </p>
      )}
      {resend.isError && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-300">
          {t('resendFailed')}
        </p>
      )}
    </div>
  );
}
