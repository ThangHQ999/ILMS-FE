'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export const LINK_CLASS =
  'rounded-lg font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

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

  return (
    <section aria-labelledby={id} className="min-w-0 space-y-3 rounded-3xl bg-surface p-5 shadow-sm dark:shadow-none sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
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
