import {
  isActiveIngestionJobStatus,
  isCompletedIngestionJobStatus,
  type IngestionJobStatus,
  type IngestionJobSummary,
} from '../schemas/ingestion.schema';

export const JOB_FILTERS = ['all', 'review', 'active', 'published', 'failed'] as const;
export type JobFilter = (typeof JOB_FILTERS)[number];

export type JobState = 'queued' | 'processing' | 'review' | 'publishing' | 'published' | 'failed';

export function jobState(status: IngestionJobStatus): JobState {
  if (status === 'AWAITING_REVIEW') return 'review';
  if (status === 'PROCESSING') return 'processing';
  if (status === 'PUBLISHING') return 'publishing';
  if (status === 'FAILED') return 'failed';
  return isCompletedIngestionJobStatus(status) ? 'published' : 'queued';
}

export function matchesFilter(status: IngestionJobStatus, filter: JobFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'active') return isActiveIngestionJobStatus(status);
  return jobState(status) === filter;
}

export function countJobs(jobs: IngestionJobSummary[]): Record<JobFilter, number> {
  const counts = { all: 0, review: 0, active: 0, published: 0, failed: 0 };
  for (const job of jobs) {
    for (const filter of JOB_FILTERS) if (matchesFilter(job.status, filter)) counts[filter] += 1;
  }
  return counts;
}

/** Documents waiting for review come first; otherwise the server order (newest first) is kept. */
export function visibleJobs(jobs: IngestionJobSummary[], filter: JobFilter, query: string): IngestionJobSummary[] {
  const needle = query.trim().toLowerCase();
  const matches = jobs.filter(
    (job) =>
      matchesFilter(job.status, filter) &&
      (!needle || [job.title, job.courseTitle].some((value) => value?.toLowerCase().includes(needle)))
  );
  return [...matches.filter((job) => job.status === 'AWAITING_REVIEW'), ...matches.filter((job) => job.status !== 'AWAITING_REVIEW')];
}

/** Server times carry no zone; the backend works in Vietnam time. */
export function parseServerTime(value?: string | null): number | null {
  if (!value) return null;
  const time = Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}+07:00`);
  return Number.isNaN(time) ? null : time;
}

export const PIPELINE_STEPS = ['upload', 'ai', 'review', 'publish'] as const;

/** Index of the step in progress (or the one that failed); `PIPELINE_STEPS.length` once published. */
export function pipelineStep(status: IngestionJobStatus, stage?: string | null): number {
  const state = jobState(status);
  if (state === 'published') return PIPELINE_STEPS.length;
  if (state === 'publishing') return 3;
  if (state === 'review') return 2;
  if (state === 'queued') return 0;
  if (state === 'failed' && (stage ?? '').toUpperCase().match(/PUBLISH|INDEX/)) return 3;
  return 1;
}
