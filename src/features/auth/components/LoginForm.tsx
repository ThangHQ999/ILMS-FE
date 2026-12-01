'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { getSafeRedirectPath } from '@/lib/auth-redirect';
import { useLoginForm } from '../hooks/useLoginForm';
import { useOAuthLogin } from '../hooks/useOAuthLogin';
import { useOwlSignals } from './scene/OwlContext';
import { OAuthProvider } from '../types';
import { ResendVerificationButton } from './ResendVerificationButton';
import { LoginSuccessOverlay } from './LoginSuccessOverlay';

export interface LoginFormProps {
  onLoginStart?: () => void;
  onLoginFailed?: () => void;
}

export function LoginForm({ onLoginStart, onLoginFailed }: LoginFormProps) {
  const tAuth = useTranslations('auth');
  const tValidation = useTranslations('validation');
  const {
    formData,
    errors,
    unverifiedEmail,
    showPassword,
    isLoading,
    isSuccess,
    celebration,
    completeLoginRedirect,
    handleChange,
    togglePasswordVisibility,
    handleLogin,
  } = useLoginForm({ onLoginStart, onLoginFailed });
  const { loginWithOAuth, loadingProvider } = useOAuthLogin();
  const [registerHref, setRegisterHref] = useState('/register');
  const isBusy = isLoading || isSuccess;

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('redirect');
    const safe = getSafeRedirectPath(raw, '');
    if (safe) {
      setRegisterHref(`/register?redirect=${encodeURIComponent(safe)}`);
    }
  }, []);
  useOwlSignals({ isPasswordShown: showPassword, errors, isSuccess });

  return (
    <div>
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{tAuth('heading')}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-sky-100/80">{tAuth('description')}</p>
        </div>

        {errors.general && (
          <div role="alert" className="mb-4 rounded-2xl bg-[#FAD2CF] text-[#B3261E] dark:bg-[#3C1919] dark:text-[#F28B82] p-3 text-xs border-none">
            {errors.general}
          </div>
        )}
        {unverifiedEmail && (
          <div className="mb-4">
            <ResendVerificationButton key={unverifiedEmail} email={unverifiedEmail} />
          </div>
        )}

        {/* Login Form */}
        <form className="space-y-5" onSubmit={handleLogin} noValidate>
          {/* Identifier Input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-800 dark:text-sky-50 flex items-center justify-between" htmlFor="login-identifier">
              <span>{tAuth('identifierLabel')}</span>
              <span className="text-xs text-slate-400">{tValidation('required')}</span>
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-4 text-slate-500 dark:text-sky-200/80 text-[20px] pointer-events-none z-10">
                mail
              </span>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                value={formData.identifier}
                onChange={handleChange}
                placeholder={tAuth('identifierPlaceholder')}
                disabled={isBusy}
                className="ilms-auth-input w-full h-12 pl-12 pr-4 text-sm rounded-full"
              />
            </div>
            {errors.identifier && <span className="text-xs text-red-500 mt-0.5">{errors.identifier}</span>}
          </div>

          {/* Password Input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-800 dark:text-sky-50" htmlFor="login-password">
              {tAuth('passwordLabel')}
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-4 text-slate-500 dark:text-sky-200/80 text-[20px] pointer-events-none z-10">
                lock
              </span>
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                placeholder={tAuth('passwordPlaceholder')}
                disabled={isBusy}
                className="ilms-auth-input w-full h-12 pl-12 pr-12 text-sm rounded-full"
              />
              <button
                type="button"
                onClick={togglePasswordVisibility}
                aria-label={tAuth('togglePassword')}
                className="absolute right-4 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? 'visibility' : 'visibility_off'}
                </span>
              </button>
            </div>
            {errors.password && <span className="text-xs text-red-500 mt-0.5">{errors.password}</span>}
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between pt-1 text-sm">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                name="rememberMe"
                type="checkbox"
                checked={formData.rememberMe}
                onChange={handleChange}
                className="w-4 h-4 rounded-md accent-[#0B57D0] bg-[#F0F4F9] dark:bg-[#282A2C] border-none cursor-pointer"
              />
              <span className="text-slate-600 dark:text-[#C4C7C5] font-medium">{tAuth('rememberMe')}</span>
            </label>
            <Link href="/forgot-password" className="text-[#0B57D0] dark:text-[#A8C7FA] hover:underline font-medium">
              {tAuth('forgotPassword')}
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isBusy}
            className={`${
              isSuccess ? 'ilms-auth-primary-success' : 'ilms-auth-primary hover:-translate-y-0.5 disabled:opacity-50'
            } w-full py-3.5 px-6 rounded-full font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 group mt-2 whitespace-nowrap cursor-pointer`}
          >
            {isSuccess ? (
              <>
                <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 stroke-current shrink-0" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 13l4 4L19 7" className="ilms-login-check-path" />
                </svg>
                <span>{tAuth('submitSuccess')}</span>
              </>
            ) : (
              <>
                <span>{isLoading ? tAuth('submitting') : tAuth('submitButton')}</span>
                <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="ilms-auth-divider my-6">{tAuth('quickLogin')}</div>

        {/* Social Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loadingProvider !== null || isBusy}
            onClick={() => loginWithOAuth('google')}
            className="ilms-auth-chip h-11 px-5 rounded-full font-semibold text-sm flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loadingProvider === 'google' ? (
              <span className="w-4 h-4 border-2 border-[#0B57D0] border-t-transparent rounded-full animate-spin shrink-0" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
              </svg>
            )}
            <span className="truncate">
              {loadingProvider === 'google' ? tAuth('connecting') : tAuth('googleLogin')}
            </span>
          </button>
          <button
            type="button"
            disabled={loadingProvider !== null || isBusy}
            onClick={() => loginWithOAuth('github')}
            className="ilms-auth-chip h-11 px-5 rounded-full font-semibold text-sm flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loadingProvider === 'github' ? (
              <span className="w-4 h-4 border-2 border-slate-700 dark:border-white border-t-transparent rounded-full animate-spin shrink-0" />
            ) : (
              <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                <path clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" fillRule="evenodd" />
              </svg>
            )}
            <span className="truncate">
              {loadingProvider === 'github' ? tAuth('connecting') : tAuth('githubLogin')}
            </span>
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-sky-100/75">
          {tAuth('noAccountPrompt')}{' '}
          <Link href={registerHref} className="font-bold text-blue-700 dark:text-sky-200 hover:underline">
            {tAuth('registerNow')}
          </Link>
        </p>

        {celebration && (
          <LoginSuccessOverlay
            user={celebration.user}
            targetPath={celebration.targetPath}
            onComplete={completeLoginRedirect}
          />
        )}
    </div>
  );
}
