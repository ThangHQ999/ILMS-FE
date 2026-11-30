'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AzotaInProgressPlayer } from '@/components/shared/AzotaInProgressPlayer';
import { MY_MASTERY_PATH } from '../../constants';
import { usePracticeSession } from '../../hooks/usePracticeSession';
import { useStartPractice } from '../../hooks/useReview';
import { masteryErrorCode } from '../../utils/error-code';
import {
  MasteryEmpty,
  MasteryError,
  MatrixSkeleton,
  PRIMARY_ACTION_CLASS,
} from '../shared/MasteryStates';
import { PracticeResultView } from './PracticeResultView';

interface PracticeSessionViewProps {
  sessionId: string;
  userFullName: string;
}

export function PracticeSessionView({ sessionId, userFullName }: PracticeSessionViewProps) {
  const t = useTranslations('mastery');
  const router = useRouter();
  const { session, submit, abandon } = usePracticeSession(sessionId);
  const start = useStartPractice();
  const [picked, setPicked] = useState<Record<string, string>>({});
  const data = session.data;
  const backHref = data
    ? `${MY_MASTERY_PATH}?classId=${data.classId}&courseId=${data.courseId}`
    : MY_MASTERY_PATH;

  const message = (title: string, description: string) => (
    <div className="mx-auto max-w-xl p-4 text-foreground sm:p-10">
      <div className="rounded-3xl bg-surface">
        <MasteryEmpty
          icon="event_busy"
          title={title}
          description={description}
          action={
            <Link className={PRIMARY_ACTION_CLASS} href={backHref}>
              {t('practice.back')}
            </Link>
          }
        />
      </div>
    </div>
  );

  if (!data) {
    if (session.isError) {
      const code = masteryErrorCode(session.error);
      if (code) return message(t('practice.loadErrorTitle'), t(`errors.${code}`));
      return (
        <div className="mx-auto max-w-xl p-4 text-foreground sm:p-10">
          <MasteryError title={t('practice.loadErrorTitle')} error={session.error} onRetry={() => void session.refetch()} />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-3xl p-4">
        <MatrixSkeleton label={t('practice.loading')} />
      </div>
    );
  }
  if (data.result) {
    return (
      <PracticeResultView
        session={data}
        result={data.result}
        backHref={backHref}
        isStarting={start.isPending}
        onRetryWrong={(conceptIds) =>
          start.mutate({ classId: data.classId, courseId: data.courseId, mode: 'FIX_WRONG', conceptIds })
        }
      />
    );
  }
  if (data.status === 'ABANDONED') return message(t('practice.abandonedTitle'), t('practice.closedDescription'));
  if (data.status !== 'CREATED') return message(t('practice.expiredTitle'), t('practice.closedDescription'));

  return (
    <AzotaInProgressPlayer
      title={t('practice.title')}
      userFullName={userFullName}
      questions={data.questions}
      selected={Object.entries(picked).map(([questionId, selectedOptionId]) => ({ questionId, selectedOptionId }))}
      hasDeadline={false}
      elapsed={0}
      syncState="idle"
      isSubmitting={submit.isPending}
      locked={submit.isPending || abandon.isPending}
      leaveDescription={t('practice.leaveDescription')}
      discardLabel={t('practice.abandon')}
      onDiscard={() => abandon.mutate(undefined, { onSuccess: () => router.push(backHref) })}
      onChoose={(questionId, optionId) => setPicked((current) => ({ ...current, [questionId]: optionId }))}
      onSubmit={() =>
        submit.mutate(
          data.questions.map((question) => ({
            questionId: question.id,
            selectedOptionId: picked[question.id] ?? null,
          }))
        )
      }
      onLeave={() => router.push(backHref)}
      onRetrySave={() => {}}
    />
  );
}
