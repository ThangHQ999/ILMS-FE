'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { ErrorState } from '@/components/shared';

export default function EditClassError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tEdit = useTranslations('classes.editPage');
  return (
    <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19] flex items-center justify-center p-6">
      <ErrorState title={tEdit('loadError')} onRetry={reset} />
    </div>
  );
}
