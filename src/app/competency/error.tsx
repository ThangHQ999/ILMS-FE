'use client';

import { useTranslations } from 'next-intl';

export default function CompetencyError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('mastery.errors');

  return (
    <div role="alert" className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <div className="max-w-md space-y-4 rounded-3xl bg-surface p-8 text-center">
        <h2 className="text-lg font-semibold">{t('loadTitle')}</h2>
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-primary-container px-5 py-2 text-sm font-medium text-on-primary-container"
        >
          {t('retry')}
        </button>
      </div>
    </div>
  );
}
