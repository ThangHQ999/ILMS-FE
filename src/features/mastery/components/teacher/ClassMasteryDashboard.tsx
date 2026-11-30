'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { StatePreviewToolbar } from '@/components/shared/StatePreviewToolbar';
import { useClassHeatmap } from '../../hooks/useClassHeatmap';
import { useClassKnowledgeGaps } from '../../hooks/useClassKnowledgeGaps';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import { readMapParams, writeMapParams, type MapParams } from '../../utils/mastery-matrix';
import { PREVIEW_STATES, type PreviewState } from '../../utils/matrix-state';
import { MasteryLegend } from '../shared/MasteryLegend';
import { KnowledgeGapsPanel } from './KnowledgeGapsPanel';
import { MasteryGraphPanel } from './MasteryGraphPanel';
import { MasteryMatrixView } from './MasteryMatrixView';
import { MasteryEmpty, MatrixSkeleton, PRIMARY_ACTION_CLASS } from '../shared/MasteryStates';
import { MasteryToolbar, type MasteryCourseOption } from './MasteryToolbar';
import { StudentMasteryDrawer, type DrawerSelection } from './StudentMasteryDrawer';

interface ClassMasteryDashboardProps {
  classId: string;
  courses: MasteryCourseOption[];
  isCoursesLoading?: boolean;
  isArchived?: boolean;
}

export function ClassMasteryDashboard({
  classId,
  courses,
  isCoursesLoading = false,
  isArchived = false,
}: ClassMasteryDashboardProps) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlParams = readMapParams(searchParams);
  const courseId = (courses.find((item) => item.id === urlParams.courseId) ?? courses[0])?.id ?? '';
  const params = { ...urlParams, courseId };
  const [selection, setSelection] = useState<(DrawerSelection & { courseId: string }) | null>(null);
  const [preview, setPreview] = useState<PreviewState>('live');
  const [searchResetKey, setSearchResetKey] = useState(0);
  const heatmap = useClassHeatmap(classId, courseId, params.page, params.search, params.view === 'table');
  const gaps = useClassKnowledgeGaps(classId, courseId, params.view === 'gaps');

  // Filters live in the URL; replaceState keeps them there without a navigation.
  const update = useCallback(
    (patch: Partial<MapParams>) => {
      const query = writeMapParams(window.location.search, patch);
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    },
    [pathname]
  );
  const changePage = useCallback((page: number) => update({ page }), [update]);
  const open = (studentId: string, studentName: string, conceptId: string | null) =>
    setSelection({ studentId, studentName, conceptId, courseId });

  if (isCoursesLoading) return <MatrixSkeleton label={t('states.loading')} />;
  if (!courseId) {
    return (
      <div className="rounded-3xl bg-surface">
        <MasteryEmpty
          icon="menu_book"
          title={t('states.noCourseTitle')}
          description={t('states.noCourseDescription')}
          action={
            <Link className={PRIMARY_ACTION_CLASS} href={`/classes/${classId}?tab=subjects`}>
              {t('states.linkCourse')}
            </Link>
          }
        />
      </div>
    );
  }

  const generatedAt = params.view === 'table' ? heatmap.data?.generatedAt : undefined;
  return (
    <section aria-labelledby="mastery-map-title" className="space-y-6">
      {process.env.NODE_ENV === 'development' && (
        <StatePreviewToolbar
          title={t('preview.title')}
          subtitle={t('preview.subtitle')}
          activeState={preview}
          onStateChange={setPreview}
          options={PREVIEW_STATES.map((key) => ({ key, label: t(`preview.${key}`) }))}
        />
      )}

      <header className="space-y-1">
        <h2 id="mastery-map-title" className="text-xl font-semibold">
          {t('teacher.title')}
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">{t('teacher.unreleasedNote')}</p>
        {generatedAt && (
          <p className="text-xs text-muted-foreground">
            {t('teacher.generatedAt', { time: format.dateTime(generatedAt) })}
          </p>
        )}
      </header>

      {(isArchived || preview === 'archived') && (
        <p role="status" className="rounded-2xl bg-warning-container px-4 py-2 text-sm text-on-warning-container">
          {t('teacher.archived')}
        </p>
      )}

      <MasteryToolbar
        courses={courses}
        params={params}
        searchResetKey={searchResetKey}
        onCourseChange={(next) => {
          update({ courseId: next, page: 0, search: '', level: 'ALL', student: '' });
          setSearchResetKey((value) => value + 1);
          setSelection(null);
        }}
        onViewChange={(view) => update({ view })}
        onLevelChange={(level) => update({ level })}
        onSearchChange={(search) => update({ search, page: 0 })}
      />

      <MasteryLegend />

      {params.view === 'graph' ? (
        <MasteryGraphPanel
          key={courseId}
          classId={classId}
          courseId={courseId}
          studentId={params.student}
          preview={preview}
          onStudentChange={(student) => update({ student })}
          onSelect={open}
        />
      ) : params.view === 'table' ? (
        <MasteryMatrixView
          classId={classId}
          query={heatmap}
          preview={preview}
          search={params.search}
          level={params.level}
          page={params.page}
          onPageChange={changePage}
          onClearSearch={() => {
            update({ search: '', page: 0 });
            setSearchResetKey((value) => value + 1);
            setPreview('live');
          }}
          onClearLevel={() => update({ level: 'ALL' })}
          onSelect={(student, conceptId) => open(student.studentId, student.studentName, conceptId)}
        />
      ) : (
        <KnowledgeGapsPanel
          query={gaps}
          preview={preview}
          onSelect={(student) => open(student.studentId, student.studentName, null)}
        />
      )}

      {selection && selection.courseId === courseId && (
        <StudentMasteryDrawer
          classId={classId}
          courseId={courseId}
          selection={selection}
          preview={preview}
          onClose={() => setSelection(null)}
        />
      )}
    </section>
  );
}
