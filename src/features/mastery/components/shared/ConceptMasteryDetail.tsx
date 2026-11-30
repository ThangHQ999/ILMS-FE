'use client';

import { useTranslations } from 'next-intl';
import { SMALL_SAMPLE_EVIDENCE } from '../../constants';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { StudentConcept } from '../../schemas/mastery.schema';
import { MasteryBadge } from './MasteryBadge';
import { MasteryRing } from './MasteryRing';
import { MasteryTrendSpark } from './MasteryTrendSpark';
import { AnswerHistory } from './AnswerHistory';

const TRENDS = ['IMPROVING', 'STABLE', 'DECLINING'] as const;
const TAG_CLASS = 'whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium';

export function ConceptMasteryDetail({ concept }: { concept: StudentConcept }) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const trend = TRENDS.find((value) => value === concept.trend);
  const lastPracticed = concept.lastPracticedAt ?? concept.lastAttemptAt;
  const points = concept.trendPoints ?? [];
  const practice = concept.practiceEvidence ?? [];

  return (
    <section aria-label={concept.conceptName} className="space-y-4">
      <div className="flex items-center gap-4">
        <MasteryRing
          status={concept.masteryStatus}
          percent={concept.masteryPercent}
          retention={concept.retention}
        />
        <div className="min-w-0 space-y-2">
          <h4 className="font-semibold">{concept.conceptName}</h4>
          <div className="flex flex-wrap gap-1.5">
            <MasteryBadge status={concept.masteryStatus} percent={concept.masteryPercent} showLabel />
            {concept.evidenceCount > 0 && concept.evidenceCount < SMALL_SAMPLE_EVIDENCE && (
              <span className={`${TAG_CLASS} bg-muted`}>{t('teacher.smallSample')}</span>
            )}
            {concept.isForgetting && (
              <span className={`${TAG_CLASS} bg-warning-container text-on-warning-container`}>
                {t('teacher.forgetting')}
              </span>
            )}
            {concept.inGraph === false && (
              <span className={`${TAG_CLASS} bg-muted`}>{t('teacher.notInGraph')}</span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {t('drawer.correctCount', { count: concept.correctCount, total: concept.totalQuestions })}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        {concept.retention != null && (
          <div>
            <dt className="text-xs text-muted-foreground">{t('drawer.retention')}</dt>
            <dd>{format.percent(concept.retention)}</dd>
          </div>
        )}
        {trend && (
          <div>
            <dt className="text-xs text-muted-foreground">{t('drawer.trendTitle')}</dt>
            <dd>{t(`drawer.trend${trend}`)}</dd>
          </div>
        )}
        {lastPracticed && (
          <div>
            <dt className="text-xs text-muted-foreground">{t('drawer.lastPracticed')}</dt>
            <dd>{format.dateTime(lastPracticed)}</dd>
          </div>
        )}
        {concept.nextReviewAt && (
          <div>
            <dt className="text-xs text-muted-foreground">{t('drawer.nextReview')}</dt>
            <dd>{format.dateTime(concept.nextReviewAt)}</dd>
          </div>
        )}
      </dl>

      {points.length > 0 && <MasteryTrendSpark points={points} />}

      <div className="space-y-2">
        <h5 className="text-xs font-semibold uppercase text-muted-foreground">{t('drawer.evidence')}</h5>
        {concept.evidence.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('drawer.noEvidence')}</p>
        ) : (
          <AnswerHistory
            items={concept.evidence.map((item) => ({
              key: `${item.quizId}/${item.questionId}/${item.submittedAt}`,
              title: item.assessmentTitle,
              preview: item.questionPreview,
              source: item.source,
              difficulty: item.difficulty,
              submittedAt: item.submittedAt,
              correct: item.correct,
            }))}
          />
        )}
      </div>

      {practice.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-xs font-semibold uppercase text-muted-foreground">
            {t('drawer.practiceEvidence')}
          </h5>
          <AnswerHistory
            items={practice.map((item) => ({
              key: `${item.sessionId}/${item.questionId}`,
              title: t('drawer.practiceItem'),
              difficulty: item.difficulty,
              submittedAt: item.submittedAt,
              correct: item.correct,
            }))}
          />
        </div>
      )}
    </section>
  );
}
