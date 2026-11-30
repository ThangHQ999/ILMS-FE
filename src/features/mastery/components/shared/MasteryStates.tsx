'use client';

import { useTranslations } from 'next-intl';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ApiError } from '@/types/common';

export const ACTION_CLASS =
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
export const PRIMARY_ACTION_CLASS = `${ACTION_CLASS} bg-primary-container text-on-primary-container`;
export const SECONDARY_ACTION_CLASS = `${ACTION_CLASS} bg-muted text-foreground`;
const FLAT_PANEL = '!max-w-none !border-0';

export function MasteryEmpty({
  icon,
  title,
  description,
  action,
}: {
  icon: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <EmptyState
      className={FLAT_PANEL}
      icon={<span aria-hidden="true" className="material-symbols-outlined !text-[32px]">{icon}</span>}
      title={title}
      description={description}
      action={action}
    />
  );
}

interface MasteryErrorProps {
  title: string;
  error?: unknown;
  onRetry: () => void;
}

export function MasteryError({ title, error, onRetry }: MasteryErrorProps) {
  const t = useTranslations('mastery.errors');
  const isForbidden = error instanceof ApiError && error.httpStatus === 403;

  return (
    <div role="alert">
      <ErrorState
        className={FLAT_PANEL}
        title={title}
        description={t(isForbidden ? 'forbiddenDescription' : 'loadDescription')}
        retryLabel={t('retry')}
        onRetry={onRetry}
      />
    </div>
  );
}

export function MatrixSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-2 rounded-3xl bg-surface p-6">
      {Array.from({ length: 7 }, (_, row) => (
        <div key={row} className="flex gap-2">
          <span className="h-9 w-40 shrink-0 animate-pulse rounded-full bg-muted" />
          {Array.from({ length: 6 }, (_, col) => (
            <span key={col} className="h-9 flex-1 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="grid gap-6 lg:grid-cols-2">
      {[0, 1].map((card) => (
        <div key={card} className="space-y-3 rounded-3xl bg-surface p-6">
          <span className="block h-5 w-40 animate-pulse rounded-full bg-muted" />
          {[0, 1, 2, 3].map((row) => (
            <span key={row} className="block h-12 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ))}
    </div>
  );
}
