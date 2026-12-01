'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import type { IngestionJobStatus } from '../../schemas/ingestion.schema';
import { jobState, type JobState } from '../../utils/job-list';

const TONES: Record<JobState, string> = {
  queued: 'bg-muted text-muted-foreground',
  processing: 'bg-info text-info-foreground',
  publishing: 'bg-info text-info-foreground',
  review: 'bg-warning-container text-on-warning-container',
  published: 'bg-success-container text-on-success-container',
  failed: 'bg-destructive text-destructive-foreground',
};

export function JobStatusChip({ status }: { status: IngestionJobStatus }) {
  const t = useTranslations('materialsHub.state');
  const state = jobState(status);
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[state]}`}>{t(state)}</span>;
}
