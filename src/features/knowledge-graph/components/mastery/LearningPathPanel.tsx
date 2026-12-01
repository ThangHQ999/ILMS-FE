'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useConfirm } from '@/components/shared/ConfirmProvider';
import type { MasteryViewState } from '../../hooks/useAppliedMastery';

const FEW_QUESTIONS = 3;

/** One flat tone per state; the icon and the words say the same, so colour is never alone. */
const LOOK = {
  MASTERED: { tone: 'bg-success-container text-on-success-container', bar: 'bg-on-success-container', icon: 'check' },
  REVIEW: { tone: 'bg-destructive text-destructive-foreground', bar: 'bg-destructive-foreground', icon: 'history' },
  LEARNING: { tone: 'bg-warning-container text-on-warning-container', bar: 'bg-on-warning-container', icon: 'trending_up' },
  UNCONFIRMED: { tone: 'bg-warning-container text-on-warning-container', bar: 'bg-on-warning-container', icon: 'question_mark' },
  NEW: { tone: 'bg-secondary text-foreground', bar: 'bg-foreground', icon: 'radio_button_unchecked' },
} as const;

interface LearningPathPanelProps {
  mastery: MasteryViewState;
  /** Full screen keeps its own controls along the top. */
  isBelowToolbar?: boolean;
  /** Takes its own column beside the graph instead of floating over it. */
  isDocked?: boolean;
  onSelectNode: (id: string | null) => void;
}

/** The way to the chosen concept, in words. It sits over the graph and works without it. */
export function LearningPathPanel({ mastery, onSelectNode, isBelowToolbar = false, isDocked = false }: LearningPathPanelProps) {
  const t = useTranslations('knowledgeGraph.path');
  // Folded, it leaves the graph and its lit way in full view.
  const [isFolded, setIsFolded] = useState(false);
  const [ownStandard, setOwnStandard] = useState('');
  const confirm = useConfirm();
  const control = mastery.overlay.learningPath;
  if (!control?.targetCode) return null;

  const { data, isLoading, errorCode } = control;
  const isClassView = Boolean(data?.classView);
  const target = data?.nodes.find((node) => node.conceptId === data.targetConceptId);
  const open = data?.nodes.filter((node) => node.state !== 'MASTERED') ?? [];
  const mastered = (data?.nodes.length ?? 0) - open.length;
  const start = data?.nodes.find((node) => node.conceptId === data.startConceptId);
  const isFollowing = control.followedCode === control.targetCode;
  const dueCount = data?.nodes.filter((node) => node.reviewDue).length ?? 0;
  // The student's own standard may only raise the course's.
  const asked = Number(ownStandard);
  const isTooLow = ownStandard !== '' && Boolean(target) && !(asked >= (target?.standard ?? 0) && asked <= 100);

  const follow = async () => {
    if (control.followedCode && !(await confirm({ title: t('replaceTitle'), message: t('replaceMessage'), confirmText: t('replaceConfirm'), cancelText: t('cancel'), variant: 'warning' }))) return;
    control.follow(ownStandard === '' || asked === target?.standard ? undefined : asked);
  };

  const stop = async () => {
    if (await confirm({ title: t('stopTitle'), message: t('stopMessage'), confirmText: t('stop'), cancelText: t('cancel'), variant: 'warning' })) control.stop();
  };

  return (
    <section
      aria-label={t('title')}
      className={`flex flex-col overflow-hidden rounded-3xl bg-surface text-foreground ${
        isDocked
          ? 'max-h-[80dvh] shadow-sm xl:h-full xl:max-h-full'
          : `absolute inset-x-2 bottom-2 z-30 shadow-xl md:inset-x-auto md:bottom-3 md:left-3 md:w-[400px] ${
              isFolded ? '' : isBelowToolbar ? 'max-h-[70%] md:top-[7.5rem] md:max-h-none' : 'max-h-[70%] md:top-3 md:max-h-none'
            }`
      }`}
    >
      <header className="flex items-start gap-3 bg-info p-4 text-info-foreground">
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">route</span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-bold leading-snug">
            {target ? t('titleFor', { name: target.label }) : t('title')}
          </h3>
          {data && (
            <p className="mt-1 text-sm">
              {isClassView
                ? t('classSummary', { steps: data.nodes.length, mastered })
                : data.alreadyMet && open.length === 0
                  ? t('alreadyMet')
                  : t('summary', { steps: data.nodes.length, mastered, questions: data.estimatedQuestions })}
            </p>
          )}
        </div>
        {!isDocked && (
        <button
          type="button"
          onClick={() => setIsFolded(!isFolded)}
          aria-expanded={!isFolded}
          aria-label={t(isFolded ? 'unfold' : 'fold')}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-foreground hover:bg-surface-hover"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{isFolded ? 'expand_less' : 'expand_more'}</span>
        </button>
        )}
        <button
          type="button"
          onClick={control.close}
          aria-label={t('close')}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-foreground hover:bg-surface-hover"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>
      </header>

      {!isFolded && (
        <>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            {isLoading && (
              <div role="status" className="space-y-3">
                <p className="text-sm text-muted-foreground">{t('loading')}</p>
                {[0, 1, 2].map((row) => <div key={row} className="h-16 animate-pulse rounded-2xl bg-muted" />)}
              </div>
            )}

            {!isLoading && !data && (
              <p role="alert" className="text-sm">
                {t(
                  errorCode === 'LEARNING_PATH_TARGET_UNKNOWN'
                    ? 'errorUnknownTarget'
                    : errorCode === 'MASTERY_ENGINE_DISABLED'
                      ? 'errorEngine'
                      : 'errorLoad',
                )}{' '}
                <button type="button" className="font-semibold underline" onClick={control.retry}>{t('retry')}</button>
              </p>
            )}

            {dueCount > 0 && (
              <p role="status" className="rounded-2xl bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground">
                {t('reviewDue', { count: dueCount })}
              </p>
            )}
            {isClassView && (
              <p className="rounded-2xl bg-background px-4 py-3 text-sm text-muted-foreground">{t('classNote')}</p>
            )}
            {data?.warnings.map((warning) => (
              <p key={warning} className="rounded-2xl bg-warning-container px-4 py-3 text-sm text-on-warning-container">
                {t(isClassView && warning === 'FEW_QUESTIONS' ? 'classFewQuestions' : `warning.${warning}`)}
              </p>
            ))}

            {data && (
              <ol>
                {data.nodes.map((node, index) => {
                  const nodeId = mastery.applied?.nodeIdByCode.get(node.conceptId);
                  const look = LOOK[node.state];
                  const isStart = node.conceptId === data.startConceptId;
                  return (
                    <li key={node.conceptId} className="flex gap-3">
                      {/* The timeline: number, then the line down to the next step. */}
                      <div className="flex flex-col items-center">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${look.tone}`}>
                          {node.step}
                        </span>
                        {index < data.nodes.length - 1 && <span className="w-0.5 flex-1 bg-muted" aria-hidden="true" />}
                      </div>
                      <button
                        type="button"
                        disabled={!nodeId}
                        onClick={() => nodeId && onSelectNode(nodeId)}
                        className={`mb-3 min-w-0 flex-1 space-y-2 rounded-2xl p-3 text-left disabled:cursor-default ${
                          isStart ? 'bg-info text-info-foreground' : 'bg-background'
                        }`}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0 break-words text-sm font-bold">{node.label}</span>
                          <span className="shrink-0 whitespace-nowrap text-base font-bold">
                            {t('scoreOfStandard', {
                              score: node.score == null ? '–' : String(Math.round(node.score)),
                              standard: Math.round(node.standard),
                            })}
                          </span>
                        </span>
                        {/* Score against the standard to reach. */}
                        <span className="relative block h-2 rounded-full bg-muted" aria-hidden="true">
                          <span className={`block h-full rounded-full ${look.bar}`} style={{ width: `${Math.min(100, node.score ?? 0)}%` }} />
                          <span className="absolute -top-0.5 h-3 w-0.5 bg-foreground" style={{ left: `${Math.min(99, node.standard)}%` }} />
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-semibold ${look.tone}`}>
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{look.icon}</span>
                            {t(`${isClassView ? 'classState' : 'state'}.${node.state}`)}
                          </span>
                          {isStart && <span className="font-bold">{t('startHere')}</span>}
                          {node.locked && (
                            <span className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">lock</span>
                              {t('locked')}
                            </span>
                          )}
                          {(isClassView || node.state !== 'MASTERED') && node.questions < FEW_QUESTIONS && <span>{t('fewQuestions')}</span>}
                          {isClassView && <span>{t('assessed', { done: node.assessedStudents ?? 0, total: node.totalStudents ?? 0 })}</span>}
                          {!nodeId && <span>{t('offScreen')}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {data && !isClassView && (
            <footer className="space-y-3 bg-background p-4">
              {start && start.questions > 0 && mastery.overlay.onPractice && (
                <button
                  type="button"
                  disabled={mastery.overlay.isStartingPractice}
                  onClick={() => mastery.overlay.onPractice?.(start.conceptId)}
                  className="w-full rounded-full bg-primary-container px-5 py-2.5 text-sm font-bold text-primary-on-container disabled:opacity-50"
                >
                  {t('practiceStart', { name: start.label })}
                </button>
              )}
              {isFollowing ? (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{t('following')}</p>
                  <button type="button" disabled={control.isSaving} onClick={() => void stop()} className="whitespace-nowrap rounded-full bg-secondary px-4 py-2 text-sm font-semibold disabled:opacity-50">
                    {t('stop')}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <label className="flex min-w-0 flex-1 items-center justify-between gap-2 text-xs">
                      <span>{t('ownStandard')}</span>
                      <input
                        type="number"
                        min={target?.standard ?? 1}
                        max={100}
                        value={ownStandard}
                        onChange={(event) => setOwnStandard(event.target.value)}
                        placeholder={String(Math.round(target?.standard ?? 70))}
                        aria-invalid={isTooLow}
                        className="w-20 rounded-full bg-surface px-3 py-1.5 text-right text-sm"
                      />
                    </label>
                  </div>
                  {isTooLow && <p role="alert" className="text-xs text-destructive-foreground">{t('standardRange', { min: Math.round(target?.standard ?? 1) })}</p>}
                  <button
                    type="button"
                    disabled={control.isSaving || isTooLow}
                    onClick={() => void follow()}
                    className="w-full rounded-full bg-info px-5 py-2.5 text-sm font-bold text-info-foreground disabled:opacity-50"
                  >
                    {t('follow')}
                  </button>
                  <p className="text-xs text-muted-foreground">{t('previewOnly')}</p>
                </>
              )}
            </footer>
          )}
        </>
      )}
    </section>
  );
}
