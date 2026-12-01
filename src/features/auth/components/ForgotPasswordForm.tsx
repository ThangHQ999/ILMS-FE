'use client';

import React, { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Mail, CheckCircle2, Send, Loader2 } from 'lucide-react';
import { useOwlSignals } from './scene/OwlContext';

interface ForgotPasswordFormProps {
  email: string;
  error?: string;
  isLoading: boolean;
  onEmailChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function ForgotPasswordForm({
  email,
  error,
  isLoading,
  onEmailChange,
  onSubmit,
}: ForgotPasswordFormProps) {
  const t = useTranslations('auth.forgotPasswordPage');
  const errors = useMemo(() => ({ email: error }), [error]);
  useOwlSignals({ isPasswordShown: false, errors });

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t('formTitle')}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-sky-100/80">{t('formDescription')}</p>
      </div>

      {/* Form */}
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="space-y-2 text-left">
          <label htmlFor="recovery-email" className="block text-sm font-semibold text-slate-800 dark:text-sky-50">
            {t('emailLabel')}
          </label>

          <div className="relative flex items-center">
            <div className="absolute left-4 z-10 flex items-center pointer-events-none text-slate-500 dark:text-sky-200/80">
              <Mail className="w-5 h-5" />
            </div>
            <input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={onEmailChange}
              placeholder={t('emailPlaceholder')}
              disabled={isLoading}
              aria-invalid={Boolean(error)}
              className={`ilms-auth-input w-full h-12 text-sm pl-11 pr-4 rounded-full ${error ? 'ring-2 ring-red-500' : ''}`}
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-300 pt-0.5">
              {error}
            </p>
          )}

          {/* Format Hint */}
          <div className="flex items-start gap-1.5 pt-1 text-slate-600 dark:text-sky-100/70">
            <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-sky-300 shrink-0 mt-0.5" />
            <span className="text-xs leading-normal">
              {t('formatHint')}
            </span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="ilms-auth-primary w-full py-3.5 px-6 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap group mt-6"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t('submitting')}</span>
            </>
          ) : (
            <>
              <span>{t('submitButton')}</span>
              <Send className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
