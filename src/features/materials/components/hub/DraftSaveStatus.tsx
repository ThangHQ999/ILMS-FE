'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import type { DraftAutosave } from '../../hooks/useDraftAutosave';

const LINK = 'rounded-full px-2 py-1 font-semibold underline whitespace-nowrap';

export function DraftSaveStatus({ autosave }: { autosave: DraftAutosave }) {
  const t = useTranslations('materialsHub.save');
  const { error, isSaving, isDirty, isInvalid } = autosave;

  if (error) {
    return (
      <span role="alert" className="flex flex-wrap items-center gap-1 rounded-3xl bg-destructive px-3 py-1 text-xs text-destructive-foreground">
        {error.message}
        {!error.conflict && (
          <button type="button" className={LINK} onClick={autosave.retry}>
            {t('retry')}
          </button>
        )}
        <button type="button" className={LINK} onClick={() => void autosave.reload()}>
          {t('reload')}
        </button>
      </span>
    );
  }

  return (
    <span role="status" className="text-xs text-muted-foreground whitespace-nowrap">
      {isInvalid ? t('invalidJson') : isSaving ? t('saving') : isDirty ? t('unsaved') : t('saved')}
    </span>
  );
}
