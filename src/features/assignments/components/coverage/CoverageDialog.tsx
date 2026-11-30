'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import type { ConceptCoverage } from '../../schemas/coverage.schema';
import { CoverageDetails } from './CoverageDetails';

export type PublishChoice = 'assign' | 'publish' | 'cancel';

const BUTTON = 'whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function CoverageDialog({
  coverage,
  onChoose,
}: {
  coverage: ConceptCoverage;
  onChoose: (choice: PublishChoice) => void;
}) {
  const t = useTranslations('mastery.coverage');
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onChoose('cancel');
      }}
      className="w-[min(36rem,calc(100vw-2rem))] rounded-3xl bg-surface p-6 text-foreground backdrop:bg-black/40"
    >
      <h2 id={titleId} className="mb-3 text-lg font-semibold">
        {t('dialogTitle')}
      </h2>
      <CoverageDetails coverage={coverage} />
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" className={`${BUTTON} bg-muted`} onClick={() => onChoose('cancel')}>
          {t('cancel')}
        </button>
        <button type="button" className={`${BUTTON} bg-muted`} onClick={() => onChoose('publish')}>
          {t('publishAnyway')}
        </button>
        <button type="button" className={`${BUTTON} bg-primary-container text-on-primary-container`} onClick={() => onChoose('assign')}>
          {t('assignNow')}
        </button>
      </div>
    </dialog>
  );
}
