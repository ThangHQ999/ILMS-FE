'use client';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useOwlSignals } from './scene/OwlContext';
import { missingPasswordRules, PASSWORD_RULES } from '../utils/password-rules';
import { useResetPassword } from '../hooks/useResetPassword';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import type { PasswordStrength } from '../hooks/useRegisterForm';

interface ResetPasswordFormProps {
  token: string;
  onSuccess: () => void;
}

export function ResetPasswordForm({ token, onSuccess }: ResetPasswordFormProps) {
  const t = useTranslations('auth.resetPasswordPage');
  const tRegister = useTranslations('auth.register');
  const tRoot = useTranslations();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const resetMutation = useResetPassword({
    onSuccess: () => {
      onSuccess();
    },
  });

  const passwordStrength: PasswordStrength = useMemo(() => {
    if (!newPassword) return { score: 0, label: tRegister('strengthEmpty'), isMax: false };
    const passedCriteria = Object.keys(PASSWORD_RULES).length - missingPasswordRules(newPassword).length;

    let label = tRegister('strengthWeak');
    if (passedCriteria === 2) label = tRegister('strengthMedium');
    else if (passedCriteria === 3) label = tRegister('strengthStrong');
    else if (passedCriteria === 4) label = tRegister('strengthVeryStrong');

    return {
      score: passedCriteria,
      label,
      isMax: passedCriteria === 4,
    };
  }, [newPassword, tRegister]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);

    if (!token) {
      setValidationError(t('missingToken'));
      return;
    }

    // Same four levels as sign-up.
    const missing = missingPasswordRules(newPassword);
    if (missing.length > 0) {
      const names = missing.map((rule) => tRoot(`validation.passwordRule.${rule}`)).join(', ');
      setValidationError(tRoot('validation.passwordWeak', { missing: names }));
      return;
    }

    if (newPassword !== confirmPassword) {
      setValidationError('validation.passwordMismatch');
      return;
    }

    resetMutation.mutate({
      token,
      newPassword,
      confirmPassword,
    });
  };

  const isPending = resetMutation.isPending;
  const apiError = resetMutation.error
    ? (resetMutation.error as Error).message || 'errors.serverError'
    : null;
  const failure = validationError || apiError;
  // Our own messages are translation keys; the server's are already text.
  const failureText = failure && tRoot.has(failure) ? tRoot(failure) : failure;

  const errors = useMemo(() => ({ password: failure ?? undefined }), [failure]);
  useOwlSignals({
    isPasswordShown: showNewPassword || showConfirmPassword,
    strength: passwordStrength.score,
    errors,
  });

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t('formTitle')}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-sky-100/80">{t('formDescription')}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* New Password */}
        <div className="space-y-2 text-left">
          <label htmlFor="new-password" className="block text-sm font-semibold text-slate-800 dark:text-sky-50">
            {t('newPasswordLabel')}
          </label>

          <div className="relative flex items-center">
            <div className="absolute left-4 z-10 flex items-center pointer-events-none text-slate-500 dark:text-sky-200/80">
              <Lock className="w-5 h-5" />
            </div>
            <input
              id="new-password"
              name="newPassword"
              type={showNewPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t('newPasswordPlaceholder')}
              disabled={isPending}
              className="ilms-auth-input w-full h-12 text-sm pl-11 pr-11 rounded-full"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              aria-label={tRegister('togglePassword')}
              className="absolute right-4 text-slate-500 hover:text-slate-700 dark:text-sky-200/70 dark:hover:text-white"
            >
              {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Password Strength Meter */}
          {newPassword.length > 0 && (
            <div className="pt-1">
              <PasswordStrengthMeter strength={passwordStrength} />
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div className="space-y-2 text-left">
          <label
            htmlFor="confirm-password"
            className="block text-sm font-semibold text-slate-800 dark:text-sky-50"
          >
            {t('confirmPasswordLabel')}
          </label>

          <div className="relative flex items-center">
            <div className="absolute left-4 z-10 flex items-center pointer-events-none text-slate-500 dark:text-sky-200/80">
              <Lock className="w-5 h-5" />
            </div>
            <input
              id="confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t('confirmPasswordPlaceholder')}
              disabled={isPending}
              className="ilms-auth-input w-full h-12 text-sm pl-11 pr-11 rounded-full"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={tRegister('toggleConfirmPassword')}
              className="absolute right-4 text-slate-500 hover:text-slate-700 dark:text-sky-200/70 dark:hover:text-white"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Validation or API Errors */}
        {failureText && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-300 pt-1">
            {failureText}
          </p>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isPending || !newPassword || !confirmPassword}
          className="ilms-auth-primary w-full py-3.5 px-6 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap mt-6"
        >
          {isPending ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t('submitting')}</span>
            </>
          ) : (
            <span>{t('submitButton')}</span>
          )}
        </button>
      </form>
    </div>
  );
}
