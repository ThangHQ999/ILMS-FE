'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { CustomSelect } from '@/components/shared';
import type { CourseClassGradebook } from '../../schemas/classwork.schema';
import { assignmentHref } from '../../utils/classworkRoutes';
import {
  assessmentRows, studentRows, summarize,
  type GradeEntry, type GradeSummary,
} from '../../utils/gradebook-view';

type Assessment = CourseClassGradebook['assessments'][number];
type Student = CourseClassGradebook['students']['items'][number];

const card = 'rounded-3xl bg-white dark:bg-[#1E1F20] shadow-sm dark:shadow-none';
const muted = 'text-xs text-slate-500 dark:text-slate-400';
const linkTone = 'text-[#0059bb] dark:text-[#A8C7FA] underline';
const chip = 'whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold';
const neutralChip = `${chip} bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300`;
const waitingChip = `${chip} bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300`;

function GradeValue({ entry, href }: { entry: GradeEntry; href: string | null }) {
  const t = useTranslations('classworkFlow');
  const format = useFormatter();
  const statusKey = `gradeStatus.${entry.status}`;
  const label = entry.score != null
    ? (entry.scoreMax != null
      ? t('score', { score: format.number(entry.score), max: format.number(entry.scoreMax) })
      : format.number(entry.score))
    : t.has(statusKey) ? t(statusKey) : t('gradeStatus.NO_SCORE');
  const tone = entry.score != null
    ? 'whitespace-nowrap text-sm font-bold'
    : entry.status === 'SUBMITTED' ? waitingChip : neutralChip;
  return href
    ? <Link className={`${tone} underline underline-offset-4`} href={href}>{label}</Link>
    : <span className={tone}>{label}</span>;
}

function submissionHref(classId: string, assessment: Assessment, entry: GradeEntry, canManage: boolean) {
  return canManage && assessment.type === 'ASSIGNMENT' && entry.submissionId
    ? `${assignmentHref(classId, assessment.deliveryId)}/submissions/${encodeURIComponent(entry.submissionId)}`
    : null;
}

function SummaryChips({ summary }: { summary: GradeSummary }) {
  const t = useTranslations('classworkFlow.book');
  const format = useFormatter();
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className={neutralChip}>{t('submittedCount', { done: summary.submitted, total: summary.total })}</span>
      {summary.waiting > 0 && <span className={waitingChip}>{t('waitingCount', { count: summary.waiting })}</span>}
      <span className={`${chip} bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-300`} title={t('averageHint')}>
        {summary.averagePercent == null
          ? t('noAverage')
          : t('average', { percent: format.number(summary.averagePercent, { maximumFractionDigits: 0 }) })}
      </span>
    </span>
  );
}

function WorkTitle({ classId, assessment, canManage }: { classId: string; assessment: Assessment; canManage: boolean }) {
  return canManage && assessment.type === 'ASSIGNMENT'
    ? <Link className={linkTone} href={assignmentHref(classId, assessment.deliveryId)}>{assessment.title}</Link>
    : <>{assessment.title}</>;
}

/** One student's work as a vertical list, so more assessments never make it wider. */
export function StudentWorkList({ classId, assessments, student, canManage }: {
  classId: string; assessments: Assessment[]; student: Student; canManage: boolean;
}) {
  const t = useTranslations('classworkFlow');
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {studentRows(assessments, student).map((row) => (
        <li key={row.assessment.id} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="break-words text-sm font-medium">
              <WorkTitle classId={classId} assessment={row.assessment} canManage={canManage} />
            </p>
            <p className={muted}>{t(`types.${row.assessment.type}`)}</p>
          </div>
          <GradeValue entry={row} href={submissionHref(classId, row.assessment, row, canManage)} />
        </li>
      ))}
    </ul>
  );
}

export function OwnGrades({ classId, assessments, student }: {
  classId: string; assessments: Assessment[]; student: Student;
}) {
  return (
    <div className={`${card} p-4 sm:p-5`}>
      <SummaryChips summary={summarize(studentRows(assessments, student))} />
      <StudentWorkList classId={classId} assessments={assessments} student={student} canManage={false} />
    </div>
  );
}

export function GradesByStudent({ classId, assessments, students }: {
  classId: string; assessments: Assessment[]; students: Student[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <ul className="flex flex-col gap-3">
      {students.map((student) => {
        const open = openId === student.studentId;
        const panelId = `grades-${student.studentId}`;
        return (
          <li key={student.studentId} className={card}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpenId(open ? null : student.studentId)}
              className="flex w-full flex-wrap items-center justify-between gap-3 rounded-3xl p-4 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <span className="min-w-0 break-words text-sm font-semibold">{student.studentName}</span>
              <span className="flex flex-wrap items-center gap-2">
                <SummaryChips summary={summarize(studentRows(assessments, student))} />
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {open ? 'expand_less' : 'expand_more'}
                </span>
              </span>
            </button>
            {open && (
              <div id={panelId} className="px-4 pb-2">
                <StudentWorkList classId={classId} assessments={assessments} student={student} canManage />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function GradesByAssessment({ classId, assessments, students, selectedId, onSelect }: {
  classId: string; assessments: Assessment[]; students: Student[];
  selectedId: string; onSelect: (id: string) => void;
}) {
  const t = useTranslations('classworkFlow');
  const assessment = assessments.find((item) => item.id === selectedId) ?? assessments[0];
  const rows = assessmentRows(assessment, students);
  return (
    <div className={`${card} flex flex-col gap-3 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-[240px] max-w-full">
          <span className={muted}>{t('book.pickAssessment')}</span>
          <CustomSelect
            value={assessment.id}
            onChange={onSelect}
            options={assessments.map((item) => ({ value: item.id, label: item.title }))}
          />
        </div>
        <SummaryChips summary={summarize(rows)} />
      </div>
      {assessment.type === 'ASSIGNMENT' && (
        <Link className={`${linkTone} self-start text-sm`} href={assignmentHref(classId, assessment.deliveryId)}>
          {t('book.openWork')}
        </Link>
      )}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {rows.map((row) => (
          <li key={row.studentId} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0 break-words text-sm font-medium">{row.studentName}</span>
            <GradeValue entry={row} href={submissionHref(classId, assessment, row, true)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
