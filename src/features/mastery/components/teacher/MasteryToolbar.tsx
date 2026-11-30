'use client';

import { useTranslations } from 'next-intl';
import { MASTERY_LEVELS } from '../../utils/mastery-level';
import { MAP_VIEWS, type LevelFilter, type MapParams, type MapView } from '../../utils/mastery-matrix';
import { StudentSearchBox } from './StudentSearchBox';

export interface MasteryCourseOption {
  id: string;
  name: string;
  code?: string;
}

interface MasteryToolbarProps {
  courses: MasteryCourseOption[];
  params: MapParams;
  /** Changes when the search must be reset from outside the input. */
  searchResetKey: number;
  onCourseChange: (courseId: string) => void;
  onViewChange: (view: MapView) => void;
  onLevelChange: (level: LevelFilter) => void;
  onSearchChange: (search: string) => void;
}

const SELECT_CLASS =
  'h-10 max-w-full rounded-full bg-surface px-4 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring dark:shadow-none';
const VIEW_LABELS = { table: 'teacher.viewTable', graph: 'teacher.viewGraph', gaps: 'teacher.viewGaps' } as const;

export function MasteryToolbar({
  courses,
  params,
  searchResetKey,
  onCourseChange,
  onViewChange,
  onLevelChange,
  onSearchChange,
}: MasteryToolbarProps) {
  const t = useTranslations('mastery');

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground">
        {t('teacher.course')}
        <select
          className={SELECT_CLASS}
          value={params.courseId}
          onChange={(event) => onCourseChange(event.target.value)}
        >
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code ? `${course.code} · ${course.name}` : course.name}
            </option>
          ))}
        </select>
      </label>

      <div role="group" aria-label={t('teacher.views')} className="flex gap-1 rounded-full bg-muted p-1">
        {MAP_VIEWS.map((view) => (
          <button
            key={view}
            type="button"
            aria-pressed={params.view === view}
            onClick={() => onViewChange(view)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${params.view === view ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground'}`}
          >
            {t(VIEW_LABELS[view])}
          </button>
        ))}
      </div>

      {params.view === 'table' && (
        <>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            {t('teacher.levelFilter')}
            <select
              className={SELECT_CLASS}
              value={params.level}
              onChange={(event) =>
                onLevelChange(MASTERY_LEVELS.find((level) => level === event.target.value) ?? 'ALL')
              }
            >
              <option value="ALL">{t('teacher.allLevels')}</option>
              {MASTERY_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {t(`levels.${level}`)}
                </option>
              ))}
            </select>
          </label>
          <StudentSearchBox key={searchResetKey} value={params.search} onCommit={onSearchChange} />
        </>
      )}
    </div>
  );
}
