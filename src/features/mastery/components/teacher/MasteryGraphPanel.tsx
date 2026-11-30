'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useClassHeatmap } from '../../hooks/useClassHeatmap';
import { useGraphHeatmap } from '../../hooks/useGraphHeatmap';
import { weakPrerequisiteLabels } from '../../utils/graph-layout';
import type { PreviewState } from '../../utils/matrix-state';
import { MasteryBadge } from '../shared/MasteryBadge';
import { MasteryGraphView } from '../shared/MasteryGraphView';
import { PRIMARY_ACTION_CLASS } from '../shared/MasteryStates';

interface MasteryGraphPanelProps {
  classId: string;
  courseId: string;
  studentId: string;
  preview: PreviewState;
  onStudentChange: (studentId: string) => void;
  onSelect: (studentId: string, studentName: string, conceptId: string) => void;
}

export function MasteryGraphPanel({
  classId,
  courseId,
  studentId,
  preview,
  onStudentChange,
  onSelect,
}: MasteryGraphPanelProps) {
  const t = useTranslations('mastery.graph');
  const [conceptId, setConceptId] = useState<string | null>(null);
  const roster = useClassHeatmap(classId, courseId, 0, '');
  const students = roster.data?.students.items ?? [];
  const student = students.find((item) => item.studentId === studentId);
  const query = useGraphHeatmap(courseId, classId, studentId || null);
  const node = studentId ? undefined : query.data?.nodes.find((item) => item.conceptId === conceptId);
  const causes = query.data && node ? weakPrerequisiteLabels(query.data, node.conceptId) : [];

  return (
    <div className="space-y-3">
      <label className="flex w-fit max-w-full flex-col gap-1 text-xs font-medium text-muted-foreground">
        {t('scope')}
        <select
          value={studentId}
          onChange={(event) => onStudentChange(event.target.value)}
          className="h-10 max-w-full rounded-full bg-surface px-4 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring dark:shadow-none"
        >
          <option value="">{t('classAverage')}</option>
          {students.map((item) => (
            <option key={item.studentId} value={item.studentId}>
              {item.studentName}
            </option>
          ))}
        </select>
      </label>
      {(roster.data?.students.totalElements ?? 0) > students.length && (
        <p className="text-xs text-muted-foreground">{t('studentLimit')}</p>
      )}

      <MasteryGraphView
        query={query}
        preview={preview}
        emptyAction={
          <Link className={PRIMARY_ACTION_CLASS} href={`/courses/${courseId}`}>
            {t('openCourse')}
          </Link>
        }
        onSelect={(id) => {
          if (studentId) onSelect(studentId, student?.studentName ?? '', id);
          else setConceptId(id);
        }}
      />

      {node && (
        <section aria-live="polite" className="space-y-2 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
          <h3 className="font-semibold">{node.label}</h3>
          <MasteryBadge status={node.mastery.masteryStatus} percent={node.mastery.masteryPercent} showLabel />
          <p className="text-sm text-muted-foreground">
            {t('assessed', {
              assessed: node.mastery.assessedStudents ?? 0,
              total: node.mastery.totalStudents ?? 0,
            })}
          </p>
          {causes.length > 0 && <p className="text-sm">{t('rootCause', { names: causes.join(', ') })}</p>}
          {node.hasQuestions === false && <p className="text-sm">{t('noQuestions')}</p>}
        </section>
      )}
    </div>
  );
}
