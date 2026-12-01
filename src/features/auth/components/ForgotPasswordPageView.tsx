'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { useForgotPasswordForm } from '../hooks/useForgotPasswordForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { ForgotPasswordSuccess } from './ForgotPasswordSuccess';
import { AuthShell } from './shell/AuthShell';

export function ForgotPasswordPageView() {
  const t = useTranslations('auth.forgotPasswordPage');
  const {
    email,
    error,
    isSubmitted,
    countdown,
    canResend,
    isLoading,
    handleEmailChange,
    handleSubmit,
    handleResend,
  } = useForgotPasswordForm();

  return (
    <AuthShell>
      {!isSubmitted ? (
        <ForgotPasswordForm
          email={email}
          error={error}
          isLoading={isLoading}
          onEmailChange={handleEmailChange}
          onSubmit={handleSubmit}
        />
      ) : (
        <ForgotPasswordSuccess
          email={email}
          countdown={countdown}
          canResend={canResend}
          isLoading={isLoading}
          onResend={handleResend}
        />
      )}
      <p className="mt-6 text-center">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline dark:text-sky-200">
          <ArrowLeft className="h-4 w-4" />
          <span>{t('backToLogin')}</span>
        </Link>
      </p>
    </AuthShell>
  );
}
