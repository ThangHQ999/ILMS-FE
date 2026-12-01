'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import type { IngestionJobStatus } from '../../schemas/ingestion.schema';
import { PIPELINE_STEPS, pipelineStep } from '../../utils/job-list';

export function JobProgress({ status, stage }: { status: IngestionJobStatus; stage?: string | null }) {
  const t = useTranslations('materialsHub.progress');
  const current = pipelineStep(status, stage);
  // A published document has nothing left to track.
  if (current === PIPELINE_STEPS.length) return null;

  return (
    <ol aria-label={t('label')} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      {PIPELINE_STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        const failed = active && status === 'FAILED';
        const icon = done ? 'check_circle' : failed ? 'error' : active ? 'radio_button_checked' : 'radio_button_unchecked';
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className={`flex items-center gap-1 whitespace-nowrap ${active ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
          >
            <span aria-hidden="true" className="material-symbols-outlined !text-[16px]">
              {icon}
            </span>
            {t(step)}
          </li>
        );
      })}
    </ol>
  );
}
