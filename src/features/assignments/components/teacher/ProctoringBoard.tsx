'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { ProctoringAttempt } from '../../services/proctoring.service';
import type { useProctoringBoard } from '../../hooks/useProctoringBoard';

export type ProctoringBoardProps = ReturnType<typeof useProctoringBoard> & { now: number };

/** Server times carry no zone; the backend works in Vietnam time. */
function toTime(value: string): number {
  return Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}+07:00`);
}

const CARD = 'rounded-2xl border border-slate-200 bg-white dark:border-[#282A2C] dark:bg-[#1E1F20]';
const FIELD =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:opacity-50 dark:border-[#282A2C] dark:bg-[#1E1F20] dark:text-[#E3E3E3]';
const BADGE: Record<ProctoringAttempt['status'], string> = {
  IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  SUBMITTED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  WAITING_FOR_RESULTS: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  EXPIRED: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
};

export function ProctoringBoard(props: ProctoringBoardProps) {
  const t = useTranslations('proctoring');
  const format = useFormatter();
  const { attempts, classes, quizzes, now } = props;
  const items = attempts?.items ?? [];

  const clock = (value?: string | null) =>
    value ? format.dateTime(toTime(value), { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—';

  const timeLeft = (attempt: ProctoringAttempt) => {
    if (attempt.status !== 'IN_PROGRESS' || !attempt.expiresAt) return '—';
    return t('minutes', { count: Math.max(0, Math.ceil((toTime(attempt.expiresAt) - now) / 60_000)) });
  };

  const emptyMessage = props.isError
    ? null
    : props.isLoading
      ? t('loading')
      : classes.length === 0
        ? t('noClass')
        : quizzes.length === 0
          ? t('noQuiz')
          : items.length === 0
            ? t('noAttempt')
            : null;

  const summary = [
    { key: 'total', value: attempts?.total },
    { key: 'inProgress', value: attempts && items.filter((a) => a.status === 'IN_PROGRESS').length },
    {
      key: 'submitted',
      value: attempts && items.filter((a) => a.status === 'SUBMITTED' || a.status === 'WAITING_FOR_RESULTS').length,
    },
    { key: 'expired', value: attempts && items.filter((a) => a.status === 'EXPIRED').length },
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('title')}</h1>
        <p className="text-sm text-slate-600 dark:text-[#C4C7C5]">{t('subtitle')}</p>
      </header>

      <p role="note" className={`${CARD} p-4 text-sm text-slate-700 dark:text-[#C4C7C5]`}>
        {t('unsupported')}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <select
          aria-label={t('classLabel')}
          className={FIELD}
          value={props.classId}
          disabled={classes.length === 0}
          onChange={(event) => props.selectClass(event.target.value)}
        >
          {classes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          aria-label={t('quizLabel')}
          className={FIELD}
          value={props.quizId}
          disabled={quizzes.length === 0}
          onChange={(event) => props.selectQuiz(event.target.value)}
        >
          {quizzes.map((quiz) => (
            <option key={quiz.id} value={quiz.id}>
              {quiz.title}
            </option>
          ))}
        </select>
        <button type="button" className={`${FIELD} font-medium sm:ml-auto`} disabled={props.isRefreshing} onClick={props.refresh}>
          {t('refresh')}
        </button>
      </div>

      {props.isError && (
        <p role="alert" className={`${CARD} p-4 text-sm text-red-700 dark:text-red-300`}>
          {t('error')}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summary.map((item) => (
          <div key={item.key} className={`${CARD} p-4`}>
            <dt className="text-xs text-slate-500 dark:text-[#C4C7C5]">{t(`summary.${item.key}`)}</dt>
            <dd className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{item.value ?? '—'}</dd>
          </div>
        ))}
      </dl>

      {emptyMessage ? (
        <p className={`${CARD} p-8 text-center text-sm text-slate-500 dark:text-[#C4C7C5]`}>{emptyMessage}</p>
      ) : items.length > 0 ? (
        <div className={`${CARD} overflow-x-auto`}>
          <table className="w-full min-w-[640px] text-left text-sm text-slate-800 dark:text-[#E3E3E3]">
            <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-[#282A2C] dark:text-[#C4C7C5]">
              <tr>
                {(['student', 'attempt', 'status', 'started', 'submittedAt', 'timeLeft', 'score'] as const).map((column) => (
                  <th key={column} scope="col" className="px-4 py-3 font-semibold">
                    {t(`columns.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((attempt) => (
                <tr key={attempt.attemptId} className="border-b border-slate-100 last:border-0 dark:border-[#282A2C]">
                  <td className="px-4 py-3">
                    <span className="block font-medium">{attempt.studentName || '—'}</span>
                    <span className="block text-xs text-slate-500 dark:text-[#C4C7C5]">{attempt.studentEmail}</span>
                  </td>
                  <td className="px-4 py-3">{attempt.attemptNumber ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${BADGE[attempt.status]}`}>
                      {t(`status.${attempt.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3">{clock(attempt.startTime)}</td>
                  <td className="px-4 py-3">{clock(attempt.submittedAt)}</td>
                  <td className="px-4 py-3">{timeLeft(attempt)}</td>
                  <td className="px-4 py-3">
                    {attempt.score == null ? '—' : `${format.number(attempt.score)} / ${format.number(attempt.maxScore ?? 10)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {attempts && attempts.total > items.length && (
        <p className="text-xs text-slate-500 dark:text-[#C4C7C5]">{t('truncated', { shown: items.length, total: attempts.total })}</p>
      )}
      {props.updatedAt > 0 && (
        <p className="text-xs text-slate-500 dark:text-[#C4C7C5]">
          {t('updated', { time: format.dateTime(props.updatedAt, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) })}
        </p>
      )}
    </div>
  );
}
