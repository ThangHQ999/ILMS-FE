'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { AtmosphericHorizonBackdrop } from '@/components/shared/AtmosphericHorizonBackdrop';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { useRenderTier } from '@/components/shared/scene/useRenderTier';
import { AuthEffects } from '../scene/AuthEffects';
import { AuthMascot } from '../scene/AuthMascot';
import { OwlProvider, useOwl } from '../scene/OwlContext';
import { fieldKind } from '../scene/owl-mood';

const MODES: Record<string, 'login' | 'register' | 'forgot' | 'reset' | 'verify'> = {
  '/login': 'login',
  '/register': 'register',
  '/forgot-password': 'forgot',
  '/reset-password': 'reset',
  '/verify-email': 'verify',
};

const BENEFITS = [
  { key: 'graph', icon: 'hub' },
  { key: 'path', icon: 'route' },
  { key: 'tutor', icon: 'forum' },
] as const;

// The shared theme toggle saves the choice to the account, and nobody is signed in here.
function ThemeButton() {
  const t = useTranslations('common');
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={t('toggleTheme')}
      className="ilms-auth-chip flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[18px]">{isDark ? 'light_mode' : 'dark_mode'}</span>
    </button>
  );
}

// Only which kind of field has the focus reaches the owl, never what is in it.
function FocusWatcher({ children }: { children: React.ReactNode }) {
  const { setField } = useOwl();
  return (
    <div
      onFocus={(event) => {
        const target = event.target as HTMLInputElement;
        // The eye button belongs to the password beside it.
        const input = target.tagName === 'INPUT' ? target : target.parentElement?.querySelector('input');
        setField(input ? fieldKind(input.name, input.type) : 'none');
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setField('none');
      }}
    >
      {children}
    </div>
  );
}

// One owl at a time, so only one 3D context exists for it: beside the story on wide screens, else above the card.
function useIsWide() {
  const [isWide, setIsWide] = useState<boolean | null>(null);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isWide;
}

function AuthShellContent({ children }: { children: React.ReactNode }) {
  const t = useTranslations('auth.shell');
  const mode = MODES[usePathname() ?? ''] ?? 'login';
  // Recovering a password is not a choice between signing in and up.
  const hasTabs = mode === 'login' || mode === 'register';
  const effects = useRenderTier();
  const hasEffects = effects.tier !== 'static';
  const isWide = useIsWide();
  const { isCelebrating } = useOwl();

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden text-slate-900 dark:text-[#EEF6FF]">
      <AtmosphericHorizonBackdrop scrollProgress={0} />
      <AuthEffects tier={effects.tier} isCelebrating={isCelebrating} onSlow={effects.degrade} onFail={effects.giveUp} />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link href="/" className="flex items-center">
            <img src="/logo-full.png" alt="ILMS" className="h-10 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="ilms-auth-chip hidden h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold sm:inline-flex">
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">arrow_back</span>
              {t('home')}
            </Link>
            <LanguageSwitcher variant="minimal" className="ilms-auth-chip h-9" />
            <ThemeButton />
          </div>
        </header>

        <main
          className={`mx-auto grid w-full max-w-[1320px] flex-1 items-center gap-10 px-4 pb-8 sm:px-8 lg:grid-cols-2 transition-all duration-300 ease-out ${
            isCelebrating ? 'delay-[220ms] scale-[0.96] opacity-0 pointer-events-none' : ''
          }`}
        >
          <section className="hidden lg:flex lg:flex-col lg:items-start" aria-labelledby="auth-story-title">
            <h2 id="auth-story-title" className="max-w-xl text-4xl font-extrabold leading-[1.15] tracking-tight text-balance xl:text-5xl">
              {t(`${mode}.title`)}{' '}
              <span className="bg-gradient-to-r from-blue-700 via-sky-600 to-indigo-700 bg-clip-text text-transparent dark:from-sky-200 dark:via-cyan-200 dark:to-indigo-200">
                {t(`${mode}.highlight`)}
              </span>
            </h2>
            <p className="mt-4 max-w-lg text-base font-medium text-slate-700 dark:text-sky-100/90">{t(`${mode}.lead`)}</p>

            <ul className="mt-7 space-y-3">
              {BENEFITS.map(({ key, icon }) => (
                <li key={key} className="flex items-center gap-3">
                  <span className="ilms-auth-chip flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                    <span aria-hidden="true" className="material-symbols-outlined text-[22px]">{icon}</span>
                  </span>
                  <span>
                    <span className="block text-sm font-bold">{t(`benefits.${key}.title`)}</span>
                    <span className="block text-sm text-slate-600 dark:text-sky-200/75">{t(`benefits.${key}.text`)}</span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 self-center">
              {isWide && <AuthMascot size={340} canDraw={effects.hasMascot} />}
            </div>
          </section>

          <div className="mx-auto w-full max-w-xl">
            {isWide === false && (
              <div className="-mb-2">
                <AuthMascot size={150} canDraw={effects.hasMascot} />
              </div>
            )}
            <div className="ilms-world-glass rounded-[2rem] p-5 sm:p-8">
              {hasTabs && (
                <nav aria-label={t('tabsLabel')} className="ilms-auth-tabs mb-6 grid grid-cols-2 gap-1 rounded-full p-1">
                  {(['login', 'register'] as const).map((item) => (
                    <Link
                      key={item}
                      href={`/${item}`}
                      aria-current={mode === item ? 'page' : undefined}
                      className={`rounded-full py-2.5 text-center text-sm font-bold transition-colors ${mode === item ? 'ilms-auth-primary' : 'text-slate-700 hover:text-blue-700 dark:text-sky-100/80 dark:hover:text-white'
                        }`}
                    >
                      {t(`${item}.tab`)}
                    </Link>
                  ))}
                </nav>
              )}
              <FocusWatcher>{children}</FocusWatcher>
            </div>
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 pb-5 text-xs text-slate-600 dark:text-sky-200/70">
          <span>© ILMS</span>
          <Link href="/terms" className="hover:underline">{t('terms')}</Link>
          <Link href="/privacy" className="hover:underline">{t('privacy')}</Link>
          {effects.isSupported && (
            <button
              type="button"
              aria-pressed={hasEffects}
              onClick={() => effects.setEnabled(!hasEffects)}
              className="ilms-auth-chip rounded-full px-3 py-1 font-semibold cursor-pointer"
            >
              {t(hasEffects ? 'effectsOn' : 'effectsOff')}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

/**
 * The full-screen world around signing in and signing up. Each page renders it for now, so changing tab
 * redraws the backdrop; a shared route layout would keep it.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <OwlProvider>
      <AuthShellContent>{children}</AuthShellContent>
    </OwlProvider>
  );
}
