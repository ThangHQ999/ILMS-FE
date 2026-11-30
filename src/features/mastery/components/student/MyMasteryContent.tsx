'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useGraphHeatmap } from '../../hooks/useGraphHeatmap';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { StudentMastery } from '../../schemas/mastery.schema';
import { compareByMastery, MASTERY_LEVELS } from '../../utils/mastery-level';
import type { LevelFilter } from '../../utils/mastery-matrix';
import { ConceptMasteryDetail } from '../shared/ConceptMasteryDetail';
import { MasteryGraphView } from '../shared/MasteryGraphView';
import { MasteryLegend } from '../shared/MasteryLegend';
import { MasteryEmpty, SECONDARY_ACTION_CLASS } from '../shared/MasteryStates';
import { MyConceptTable } from './MyConceptTable';

interface MyMasteryContentProps {
  classId: string;
  courseId: string;
  userId: string;
  data: StudentMastery;
  view: 'table' | 'graph';
  level: LevelFilter;
  onViewChange: (view: 'table' | 'graph') => void;
  onLevelChange: (level: LevelFilter) => void;
}

export function MyMasteryContent({
  classId,
  courseId,
  userId,
  data,
  view,
  level,
  onViewChange,
  onLevelChange,
}: MyMasteryContentProps) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Only the signed-in student's own id is ever requested here.
  const graph = useGraphHeatmap(courseId, classId, userId, view === 'graph');
  const selected = data.concepts.find((concept) => concept.conceptId === selectedId);
  const shown = data.concepts
    .filter((concept) => level === 'ALL' || concept.masteryStatus === level)
    .sort(compareByMastery);
  const countOf = (status: string) => data.concepts.filter((c) => c.masteryStatus === status).length;
  const percent = (value: number | null | undefined) => (value == null ? null : format.percent(value));
  const stats = [
    { label: t('student.overall'), value: percent(data.overallMastery) ?? '—' },
    { label: t('student.masteredCount'), value: countOf('MASTERED') },
    { label: t('student.weakCount'), value: countOf('WEAK') },
    { label: t('student.fadingCount'), value: data.forgettingCount },
    { label: t('student.classAverage'), value: percent(data.classAverageOverall) },
  ].filter((item) => item.value != null);

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats.map((item) => (
          <div key={item.label} className="rounded-3xl bg-surface p-4 shadow-sm dark:shadow-none">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div role="group" aria-label={t('student.views')} className="flex gap-1 rounded-full bg-muted p-1">
          {(['table', 'graph'] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={view === item}
              onClick={() => onViewChange(item)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${view === item ? 'bg-surface shadow-sm' : 'text-muted-foreground'}`}
            >
              {t(item === 'table' ? 'student.tabTable' : 'student.tabGraph')}
            </button>
          ))}
        </div>
        {view === 'table' && (
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            {t('student.levelFilter')}
            <select
              value={level}
              onChange={(event) =>
                onLevelChange(MASTERY_LEVELS.find((item) => item === event.target.value) ?? 'ALL')
              }
              className="h-10 rounded-full bg-surface px-4 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring dark:shadow-none"
            >
              <option value="ALL">{t('teacher.allLevels')}</option>
              {MASTERY_LEVELS.map((item) => (
                <option key={item} value={item}>
                  {t(`levels.${item}`)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <MasteryLegend />

      {view === 'graph' ? (
        <MasteryGraphView query={graph} onSelect={setSelectedId} />
      ) : shown.length === 0 ? (
        <div className="rounded-3xl bg-surface">
          <MasteryEmpty
            icon="filter_alt_off"
            title={t('student.noLevelTitle')}
            description={t('student.noLevelDescription')}
            action={
              <button type="button" className={SECONDARY_ACTION_CLASS} onClick={() => onLevelChange('ALL')}>
                {t('student.clearLevel')}
              </button>
            }
          />
        </div>
      ) : (
        <MyConceptTable
          concepts={shown}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
        />
      )}

      {selected && (
        <div aria-live="polite" className="space-y-3 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
          <button type="button" className="text-sm font-semibold underline" onClick={() => setSelectedId(null)}>
            {t('student.hideDetails')}
          </button>
          <ConceptMasteryDetail concept={selected} />
        </div>
      )}
    </div>
  );
}
