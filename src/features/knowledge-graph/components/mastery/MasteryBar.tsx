'use client';

import { useTranslations } from 'next-intl';
import type { AppliedMastery, MasteryOverlay } from '../../model/mastery-overlay';

interface MasteryBarProps {
  overlay: MasteryOverlay;
  applied: AppliedMastery | null;
  isOn: boolean;
  onToggle: () => void;
  onSelectNode: (id: string) => void;
}

const CHIP = 'whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold';

/** The switch for the mastery layer, whose mastery it is, and what to learn next. */
export function MasteryBar({ overlay, applied, isOn, onToggle, onSelectNode }: MasteryBarProps) {
  const t = useTranslations('knowledgeGraph.mastery');
  const isUnavailable = overlay.status === 'noCourse' || overlay.status === 'noClass';
  const nextCode = applied?.result.nextId ?? null;
  const nextId = nextCode ? applied?.nodeIdByCode.get(nextCode) : undefined;
  const next = overlay.concepts.find((concept) => concept.id === nextCode);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={isOn && !isUnavailable}
        disabled={isUnavailable}
        onClick={onToggle}
        className={`${CHIP} flex items-center gap-1.5 shadow-sm disabled:opacity-60 ${
          isOn && !isUnavailable ? 'bg-primary-container text-primary-on-container' : 'bg-surface text-foreground'
        }`}
      >
        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">school</span>
        {t('title')}
      </button>

      {isUnavailable && <p className="text-xs text-muted-foreground">{t(overlay.status === 'noCourse' ? 'noCourse' : 'noClass')}</p>}

      {overlay.learningPath?.followedCode && overlay.learningPath.targetCode !== overlay.learningPath.followedCode && (
        <button
          type="button"
          onClick={() => overlay.learningPath?.show(overlay.learningPath.followedCode ?? '')}
          className={`${CHIP} flex items-center gap-1.5 bg-info text-info-foreground`}
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">route</span>
          {t('myPath')}
        </button>
      )}

      {isOn && !isUnavailable && (
        <>
          {overlay.classes.length > 1 && (
            <select
              aria-label={t('classCourse')}
              value={overlay.classKey}
              onChange={(event) => overlay.onSelectClass(event.target.value)}
              className="h-9 max-w-[220px] rounded-full bg-surface px-3 text-xs text-foreground shadow-sm"
            >
              {overlay.classes.map((item) => (
                <option key={item.key} value={item.key}>{item.label}</option>
              ))}
            </select>
          )}
          {overlay.status === 'loading' && <p className="text-xs text-muted-foreground">{t('loading')}</p>}
          {overlay.status === 'noGraph' && <p className="text-xs text-muted-foreground">{t('empty')}</p>}
          {overlay.status === 'error' && (
            <button type="button" onClick={overlay.onRetry} className={`${CHIP} bg-destructive text-destructive-foreground`}>
              {t('loadError')} {t('retry')}
            </button>
          )}
          {applied && (
            <>
              <p className={`${CHIP} bg-surface text-foreground shadow-sm`}>
                {overlay.isStudent
                  ? t('summary', { open: applied.result.unlockedCount, total: overlay.concepts.length, passed: applied.result.passedCount })
                  : t('classSummary', { total: overlay.concepts.length, passed: applied.result.passedCount })}
              </p>
              <p className="text-xs text-muted-foreground">
                {applied.progressByNodeId.size === 0 ? t('noMatch') : t(overlay.isStudent ? 'ownView' : 'classView')}
              </p>
              {overlay.isStudent && next && nextId && (
                <button
                  type="button"
                  onClick={() => onSelectNode(nextId)}
                  className={`${CHIP} max-w-full truncate bg-success-container text-success-on-container`}
                >
                  {t('nextUp', { name: next.label })}
                </button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
