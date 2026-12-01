'use client';

import React, { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import type { IngestionJobSummary } from '../../schemas/ingestion.schema';
import { countJobs, JOB_FILTERS, parseServerTime, visibleJobs, type JobFilter } from '../../utils/job-list';
import { JobStatusChip } from './JobStatusChip';

interface JobListProps {
  jobs: IngestionJobSummary[];
  selectedJobId: string | null;
  onSelect: (jobId: string) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  className?: string;
}

const PILL = 'whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold';

export function JobList({ jobs, selectedJobId, onSelect, isLoading, isError, onRetry, className = '' }: JobListProps) {
  const t = useTranslations('materialsHub');
  const format = useFormatter();
  const [filter, setFilter] = useState<JobFilter>('all');
  const [query, setQuery] = useState('');
  const counts = countJobs(jobs);
  const visible = visibleJobs(jobs, filter, query);

  return (
    <section aria-label={t('list.label')} className={`min-h-0 flex-col gap-3 rounded-3xl bg-surface p-4 shadow-sm dark:shadow-none ${className}`}>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label={t('list.search')}
        placeholder={t('list.search')}
        className="w-full rounded-full bg-background px-4 py-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap gap-1.5">
        {JOB_FILTERS.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`${PILL} ${filter === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-surface-hover'}`}
          >
            {t(`filters.${key}`)} {counts[key]}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div role="status" aria-label={t('list.loading')} className="space-y-2">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="h-16 animate-pulse rounded-3xl bg-background" />
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="space-y-3 p-4 text-center text-sm text-muted-foreground">
            <p>{t('list.error')}</p>
            <button type="button" className={`${PILL} bg-primary text-primary-foreground`} onClick={onRetry}>
              {t('retry')}
            </button>
          </div>
        ) : visible.length === 0 ? (
          <p role="status" className="p-4 text-center text-sm text-muted-foreground">
            {jobs.length === 0 ? t('list.empty') : t('list.noMatch')}
          </p>
        ) : (
          <ul className="space-y-1">
            {visible.map((job) => {
              const time = parseServerTime(job.updatedAt ?? job.createdAt);
              const meta = [
                job.courseTitle,
                time === null ? null : format.dateTime(time, { day: '2-digit', month: '2-digit', year: 'numeric' }),
              ].filter(Boolean);
              return (
                <li key={job.jobId}>
                  <button
                    type="button"
                    aria-current={job.jobId === selectedJobId ? 'true' : undefined}
                    onClick={() => onSelect(job.jobId)}
                    className={`w-full rounded-3xl px-4 py-3 text-left ${job.jobId === selectedJobId ? 'bg-surface-hover' : 'hover:bg-background'}`}
                  >
                    <span className="block truncate text-sm font-semibold text-foreground" title={job.title}>
                      {job.title}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">{meta.join(' · ')}</span>
                      <JobStatusChip status={job.status} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
