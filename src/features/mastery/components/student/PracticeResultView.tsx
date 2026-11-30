'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { PracticeResult, PracticeSession } from '../../schemas/mastery.schema';
import { MasteryDeltaList } from '../shared/MasteryDeltaList';
import { PRIMARY_ACTION_CLASS, SECONDARY_ACTION_CLASS } from '../shared/MasteryStates';

interface PracticeResultViewProps {
  session: PracticeSession;
  result: PracticeResult;
  backHref: string;
  isStarting: boolean;
  onRetryWrong: (conceptIds: string[]) => void;
}

export function PracticeResultView({ session, result, backHref, isStarting, onRetryWrong }: PracticeResultViewProps) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const questions = new Map(session.questions.map((question) => [question.id, question]));
  const wrongConcepts = [
    ...new Set(result.items.filter((item) => !item.correct).flatMap((item) => item.conceptIds)),
  ].slice(0, 3);

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 text-foreground sm:p-8">
      <header className="space-y-2 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
        <h1 className="text-xl font-semibold">{t('practice.resultTitle')}</h1>
        <p className="text-sm">
          {t('practice.score', {
            correct: result.correctCount,
            total: result.total,
            percent: format.percent(result.scorePercent),
          })}
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          {wrongConcepts.length > 0 && (
            <button
              type="button"
              className={`${PRIMARY_ACTION_CLASS} disabled:opacity-50`}
              disabled={isStarting}
              onClick={() => onRetryWrong(wrongConcepts)}
            >
              {t('practice.retryWrong')}
            </button>
          )}
          <Link className={SECONDARY_ACTION_CLASS} href={backHref}>
            {t('practice.back')}
          </Link>
        </div>
      </header>

      <ol className="space-y-3">
        {result.items.map((item, index) => {
          const question = questions.get(item.questionId);
          const text = (id: string | null | undefined) =>
            question?.options.find((option) => option.id === id)?.content;
          return (
            <li key={item.questionId} className="space-y-2 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={`material-symbols-outlined !text-[18px] ${item.correct ? 'text-on-success-container' : 'text-destructive-foreground'}`}
                >
                  {item.correct ? 'check_circle' : 'cancel'}
                </span>
                {t('practice.question', { number: index + 1 })} ·{' '}
                {t(item.correct ? 'drawer.correct' : 'drawer.incorrect')}
              </p>
              {question && <p className="font-medium">{question.content}</p>}
              <dl className="space-y-1 text-sm">
                <div>
                  <dt className="inline text-muted-foreground">{t('practice.yourAnswer')}: </dt>
                  <dd className="inline">{text(item.selectedOptionId) ?? t('practice.blank')}</dd>
                </div>
                <div>
                  <dt className="inline text-muted-foreground">{t('practice.correctAnswer')}: </dt>
                  <dd className="inline">{text(item.correctOptionId) ?? '—'}</dd>
                </div>
                {item.explanation && (
                  <div>
                    <dt className="inline text-muted-foreground">{t('practice.explanation')}: </dt>
                    <dd className="inline">{item.explanation}</dd>
                  </div>
                )}
              </dl>
            </li>
          );
        })}
      </ol>

      {result.masteryDelta.length > 0 && (
        <section className="space-y-3 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
          <h2 className="font-semibold">{t('delta.title')}</h2>
          <MasteryDeltaList items={result.masteryDelta} />
        </section>
      )}
    </div>
  );
}
