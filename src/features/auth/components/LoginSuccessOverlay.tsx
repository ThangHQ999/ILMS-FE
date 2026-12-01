'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import type { UserProfile } from '../schemas/auth.schema';
import {
  formatUserDisplayName,
  getGreetingTimeSlot,
  getRedirectDestinationKind,
  getUserInitials,
  getUserRoleKey,
  resolveTransitionTiming,
} from '../utils/login-success';
import { StarlightBurstCanvas } from './scene/StarlightBurstCanvas';

export interface LoginSuccessOverlayProps {
  user: UserProfile;
  targetPath: string;
  onComplete: () => void;
  skipIntroDelay?: boolean;
}

export function LoginSuccessOverlay({
  user,
  targetPath,
  onComplete,
  skipIntroDelay = false,
}: LoginSuccessOverlayProps) {
  const tSuccess = useTranslations('auth.success');
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const [mounted, setMounted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isRevealed, setIsRevealed] = useState(skipIntroDelay);
  const [isDissolving, setIsDissolving] = useState(false);
  const [hasAvatarError, setHasAvatarError] = useState(false);

  const hasCompletedRef = useRef(false);
  const hasSkippedRef = useRef(false);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dissolveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishOnce = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    onCompleteRef.current();
  }, []);

  const clearMainTimers = useCallback(() => {
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    if (dissolveTimerRef.current) clearTimeout(dissolveTimerRef.current);
    if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
  }, []);

  useEffect(() => {
    setMounted(true);
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPrefersReducedMotion(reduced);

    const { revealDelayMs, dissolveStartMs, totalMs } = resolveTransitionTiming(reduced, {
      skipIntroDelay,
    });

    if (revealDelayMs <= 0) {
      setIsRevealed(true);
    } else {
      revealTimerRef.current = setTimeout(() => {
        setIsRevealed(true);
      }, revealDelayMs);
    }

    dissolveTimerRef.current = setTimeout(() => {
      setIsDissolving(true);
    }, dissolveStartMs);

    completeTimerRef.current = setTimeout(() => {
      finishOnce();
    }, totalMs);

    return () => {
      clearMainTimers();
      if (skipTimerRef.current) {
        clearTimeout(skipTimerRef.current);
      }
    };
  }, [clearMainTimers, finishOnce, skipIntroDelay]);

  const handleSkip = useCallback(() => {
    if (hasCompletedRef.current || hasSkippedRef.current) return;
    hasSkippedRef.current = true;
    clearMainTimers();
    setIsRevealed(true);
    setIsDissolving(true);
    if (prefersReducedMotion) {
      finishOnce();
      return;
    }
    skipTimerRef.current = setTimeout(() => {
      finishOnce();
    }, 180);
  }, [clearMainTimers, finishOnce, prefersReducedMotion]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSkip]);

  const timing = useMemo(
    () => resolveTransitionTiming(prefersReducedMotion, { skipIntroDelay }),
    [prefersReducedMotion, skipIntroDelay],
  );
  const activeDurationMs = Math.max(200, timing.dissolveStartMs - timing.revealDelayMs);
  const displayName = useMemo(() => formatUserDisplayName(user), [user]);
  const initials = useMemo(() => getUserInitials(user), [user]);
  const timeSlot = useMemo(() => getGreetingTimeSlot(), []);
  const destinationKind = useMemo(() => getRedirectDestinationKind(targetPath), [targetPath]);
  const roleKey = useMemo(() => getUserRoleKey(user.roleName), [user.roleName]);

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  const avatarUrl = user.avatarUrl?.trim();
  const showAvatarImage = Boolean(avatarUrl) && !hasAvatarError;
  const ringStyle = { '--ilms-ring-duration': `${activeDurationMs}ms` } as React.CSSProperties;
  const progressStyle = { '--ilms-progress-duration': `${activeDurationMs}ms` } as React.CSSProperties;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 select-none"
    >
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-slate-900/10 dark:bg-[#020817]/35 backdrop-blur-[6px] transition-opacity duration-300 ${
          isRevealed ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <StarlightBurstCanvas isActive={isRevealed && !prefersReducedMotion} isDark={isDark} />

      {isRevealed && (
        <div
          className={`ilms-world-glass ilms-login-card-in relative z-10 flex w-full max-w-sm flex-col items-center overflow-hidden rounded-[2rem] px-7 py-8 text-center transition-all duration-300 ease-in-out ${
            isDissolving ? 'scale-[1.05] opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <span aria-hidden="true" className="ilms-login-sheen" />

          <div
            style={{ '--stagger-delay': '0ms' } as React.CSSProperties}
            className="ilms-login-stagger relative mb-5 flex h-24 w-24 items-center justify-center"
          >
            <span
              aria-hidden="true"
              className="ilms-login-aura-ring absolute inset-0 rounded-full border border-blue-400/50 dark:border-sky-300/45"
            />

            <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                strokeWidth="3"
                className="stroke-blue-200/55 dark:stroke-sky-400/20"
              />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                strokeWidth="3.2"
                strokeLinecap="round"
                pathLength={100}
                style={ringStyle}
                className="ilms-login-ring-progress stroke-blue-600 dark:stroke-sky-300"
              />
            </svg>

            <div className="relative flex h-[74px] w-[74px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-lg font-extrabold text-white shadow-sm dark:from-sky-300 dark:to-cyan-300 dark:text-slate-950">
              {showAvatarImage ? (
                <img
                  src={avatarUrl ?? ''}
                  alt={displayName}
                  className="h-full w-full object-cover"
                  onError={() => setHasAvatarError(true)}
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>

            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white ring-[3px] ring-white dark:bg-emerald-400 dark:text-slate-950 dark:ring-[#0c1a38]"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 stroke-current" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 13l4 4L19 7" className="ilms-login-check-path" />
              </svg>
            </span>
          </div>

          <div
            style={{ '--stagger-delay': '55ms' } as React.CSSProperties}
            className="ilms-login-stagger mb-2.5 flex flex-wrap items-center justify-center gap-1.5"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-200">
              {tSuccess('badge')}
            </span>
            {roleKey && (
              <span className="inline-flex items-center rounded-full bg-blue-600/10 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-sky-300/15 dark:text-sky-200">
                {tSuccess(`role.${roleKey}`)}
              </span>
            )}
          </div>

          <h2
            style={{ '--stagger-delay': '110ms' } as React.CSSProperties}
            className="ilms-login-stagger text-xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance"
          >
            {tSuccess(`greeting.${timeSlot}`, { name: displayName })}
          </h2>

          <p
            style={{ '--stagger-delay': '165ms' } as React.CSSProperties}
            className="ilms-login-stagger mt-1.5 text-sm font-medium text-slate-600 dark:text-sky-100/80"
          >
            {tSuccess(`destination.${destinationKind}`)}
          </p>

          <div
            style={{ '--stagger-delay': '220ms' } as React.CSSProperties}
            className="ilms-login-stagger mt-5 flex w-full flex-col items-center"
          >
            <div
              aria-hidden="true"
              className="h-1 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-sky-200/15"
            >
              <div
                style={progressStyle}
                className="ilms-login-progress-fill h-full w-full rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 dark:from-sky-300 dark:via-cyan-300 dark:to-emerald-300"
              />
            </div>

            <button
              type="button"
              onClick={handleSkip}
              className="ilms-auth-chip mt-4 inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-bold cursor-pointer"
            >
              <span>{tSuccess('skipButton')}</span>
              <span aria-hidden="true" className="material-symbols-outlined text-[15px]">
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      )}

      <div
        aria-hidden="true"
        className={`ilms-login-portal-glow pointer-events-none fixed inset-0 z-[15] transition-all duration-300 ease-out ${
          isDissolving ? 'scale-125 opacity-100' : 'scale-[0.85] opacity-0'
        }`}
      />

      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-20 bg-[var(--background)] transition-opacity duration-300 ease-in-out ${
          isDissolving ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>,
    document.body,
  );
}
