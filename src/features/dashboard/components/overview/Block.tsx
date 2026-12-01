'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export const LINK_CLASS =
  'rounded-lg font-semibold text-info-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** Flat tonal colours from the theme; each block keeps one so it can be found at a glance. */
const TONES = {
  blue: 'bg-info text-info-foreground',
  green: 'bg-success-container text-on-success-container',
  amber: 'bg-warning-container text-on-warning-container',
  red: 'bg-destructive text-destructive-foreground',
};

const BLOCK_LOOK: Record<string, { tone: keyof typeof TONES; icon: string }> = {
  'dashboard-queue': { tone: 'blue', icon: 'grading' },
  'dashboard-attention': { tone: 'red', icon: 'priority_high' },
  'dashboard-upcoming': { tone: 'amber', icon: 'schedule' },
  'dashboard-today': { tone: 'green', icon: 'today' },
  'dashboard-news': { tone: 'amber', icon: 'notifications' },
  'dashboard-todo': { tone: 'blue', icon: 'checklist' },
  'dashboard-grades': { tone: 'green', icon: 'military_tech' },
  'dashboard-classes': { tone: 'blue', icon: 'school' },
};

export interface BlockState {
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

interface BlockProps extends BlockState {
  id: string;
  title: string;
  action?: ReactNode;
  emptyText?: string | null;
  children?: ReactNode;
}

/** One dashboard block with its own loading, error and empty states. */
export function Block({ id, title, action, isLoading, isError, onRetry, emptyText, children }: BlockProps) {
  const t = useTranslations('dashboard.overview');
  const look = BLOCK_LOOK[id] ?? { tone: 'blue' as const, icon: 'info' };

  return (
    <section aria-labelledby={id} className="min-w-0 space-y-3 rounded-3xl bg-surface p-5 shadow-sm dark:shadow-none sm:p-6">
      <div className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-3 [&_a]:shrink-0 [&_a]:whitespace-nowrap [&_a]:text-current ${TONES[look.tone]}`}>
        <div className="flex min-w-0 items-center gap-2">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {look.icon}
          </span>
          <h2 id={id} className="break-words text-base font-semibold">
            {title}
          </h2>
        </div>
        {action}
      </div>
      {isLoading ? (
        <span role="status" aria-label={t('loading')} className="block h-20 animate-pulse rounded-2xl bg-muted" />
      ) : isError ? (
        <p role="alert" className="text-sm">
          {t('loadError')}{' '}
          <button type="button" className={LINK_CLASS} onClick={onRetry}>
            {t('retry')}
          </button>
        </p>
      ) : emptyText ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        children
      )}
    </section>
  );
}
