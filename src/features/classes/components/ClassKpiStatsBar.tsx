'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import type { ClassKpiStats, StudentClassKpiStats, WorkspaceRoleMode } from '../types';

interface ClassKpiStatsBarProps {
  workspaceMode?: WorkspaceRoleMode;
  stats: ClassKpiStats;
  studentStats?: StudentClassKpiStats;
  onKpiClick?: (type: string) => void;
  activeKpi?: string | null;
}

export const ClassKpiStatsBar = React.memo(function ClassKpiStatsBar({
  workspaceMode = 'faculty',
  stats,
  studentStats = {
    enrolledClassesCount: 0,
    upcomingAssignmentsCount: 0,
    avgProgressPercent: 0,
  },
  onKpiClick,
  activeKpi,
}: ClassKpiStatsBarProps) {
  const t = useTranslations('classes.kpi');

  if (workspaceMode === 'student') {
    const hasGpa = typeof studentStats.gpa === 'number' && !isNaN(studentStats.gpa);
    const hasTasks = (studentStats.upcomingAssignmentsCount ?? 0) > 0;
    const hasEnrolled = (studentStats.enrolledClassesCount ?? 0) > 0;

    return (
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
        {/* KPI 1: Lớp đang theo học */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onKpiClick?.('enrolled')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onKpiClick?.('enrolled');
            }
          }}
          className={`group p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-md hover:border-blue-200 dark:hover:border-blue-800 ${
            activeKpi === 'enrolled'
              ? 'ring-2 ring-blue-500 border-blue-500/50'
              : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t('studentEnrolledLabel')}
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <span className="material-symbols-outlined text-[22px]">school</span>
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {studentStats.enrolledClassesCount ?? 0}
            </span>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {t('studentEnrolledUnit')}
            </span>
          </div>

          <div
            className={`mt-3 flex items-center gap-1.5 text-xs font-medium truncate ${
              hasEnrolled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {hasEnrolled ? 'check_circle' : 'info'}
            </span>
            <span className="truncate">
              {hasEnrolled ? t('studentEnrolledActive') : t('studentEnrolledEmpty')}
            </span>
          </div>
        </div>

        {/* KPI 2: Bài tập cần nộp */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onKpiClick?.('tasks')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onKpiClick?.('tasks');
            }
          }}
          className={`group p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-md ${
            activeKpi === 'tasks'
              ? 'ring-2 ring-rose-500 border-rose-500/50'
              : hasTasks
              ? 'border-rose-200/80 dark:border-rose-900/60 ring-1 ring-rose-500/10 hover:border-rose-300'
              : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span
              className={`text-xs font-semibold flex items-center gap-1.5 uppercase tracking-wider ${
                hasTasks
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {hasTasks && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />}
              <span>{t('studentTasksLabel')}</span>
            </span>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                hasTasks
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">assignment</span>
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <span
              className={`font-display text-3xl font-extrabold tracking-tight ${
                hasTasks
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {studentStats.upcomingAssignmentsCount ?? 0}
            </span>
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {t('studentTasksUnit')}
            </span>
          </div>

          <div
            className={`mt-3 flex items-center gap-1.5 text-xs font-medium truncate ${
              hasTasks
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {hasTasks ? 'alarm' : 'check_circle'}
            </span>
            <span className="truncate font-semibold">
              {hasTasks
                ? t('studentTasksPending', { count: studentStats.upcomingAssignmentsCount ?? 0 })
                : t('studentTasksEmpty')}
            </span>
          </div>
        </div>

        {/* KPI 3: Điểm trung bình hệ 10 */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onKpiClick?.('gpa')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onKpiClick?.('gpa');
            }
          }}
          className={`group p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-md ${
            activeKpi === 'gpa'
              ? 'ring-2 ring-emerald-500 border-emerald-500/50'
              : hasGpa
              ? 'border-emerald-200/80 dark:border-emerald-900/60 ring-1 ring-emerald-500/10 hover:border-emerald-300'
              : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t('studentGpaLabel')}
            </span>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                hasGpa
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">workspace_premium</span>
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <span
              className={`font-display text-3xl font-extrabold tracking-tight ${
                hasGpa
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-slate-500 font-mono'
              }`}
            >
              {hasGpa ? studentStats.gpa!.toFixed(1) : '--'}
            </span>
            <span className="text-sm font-semibold text-slate-400">
              / 10
            </span>
          </div>

          <div
            className={`mt-3 flex items-center gap-1.5 text-xs font-medium truncate ${
              hasGpa
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {hasGpa ? 'trending_up' : 'info'}
            </span>
            <span className="truncate">
              {hasGpa
                ? (studentStats.gpaTrendText || (studentStats.gpa! >= 8.5 ? t('studentGpaExcellent') : studentStats.gpa! >= 7.0 ? t('studentGpaGood') : studentStats.gpa! >= 5.0 ? t('studentGpaPass') : t('studentGpaNeedsWork')))
                : t('studentGpaEmpty')}
            </span>
          </div>
        </div>
      </section>
    );
  }

  // Faculty Mode KPIs
  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
      {/* KPI 1: ĐANG GIẢNG DẠY */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onKpiClick?.('teaching')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onKpiClick?.('teaching');
          }
        }}
        className={`group p-5 rounded-2xl bg-white dark:bg-slate-900 border shadow-2xs hover:shadow-md hover:border-blue-200 dark:hover:border-blue-800 transition-all cursor-pointer relative overflow-hidden ${
          activeKpi === 'teaching'
            ? 'ring-2 ring-blue-500 border-blue-500/50'
            : 'border-slate-200/80 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {t('facultyTeachingLabel')}
          </span>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center transition-transform group-hover:scale-110">
            <span className="material-symbols-outlined text-[22px]">school</span>
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {stats.activeClassesCount ?? 0}
          </span>
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {t('facultyTeachingUnit')}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>
          <span className="truncate">{t('facultyTeachingSub')}</span>
        </div>
      </div>

      {/* KPI 2: TỔNG HỌC VIÊN */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onKpiClick?.('students')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onKpiClick?.('students');
          }
        }}
        className={`group p-5 rounded-2xl bg-white dark:bg-slate-900 border shadow-2xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all cursor-pointer relative overflow-hidden ${
          activeKpi === 'students'
            ? 'ring-2 ring-indigo-500 border-indigo-500/50'
            : 'border-slate-200/80 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {t('facultyStudentsLabel')}
          </span>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center transition-transform group-hover:scale-110">
            <span className="material-symbols-outlined text-[22px]">group</span>
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {stats.totalStudentsCount ?? 0}
          </span>
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {t('facultyStudentsUnit')}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
          <span className="material-symbols-outlined text-[16px]">trending_up</span>
          <span className="truncate">{t('facultyStudentsSub')}</span>
        </div>
      </div>

      {/* KPI 3: CẦN XỬ LÝ NGAY */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onKpiClick?.('pending')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onKpiClick?.('pending');
          }
        }}
        className={`group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900/60 shadow-2xs hover:shadow-md hover:border-rose-300 transition-all cursor-pointer relative overflow-hidden ring-1 ring-rose-500/10 ${
          activeKpi === 'pending'
            ? 'ring-2 ring-rose-500 border-rose-500/50'
            : ''
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>{t('facultyPendingLabel')}</span>
          </span>
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-transform group-hover:scale-110">
            <span className="material-symbols-outlined text-[22px]">pending_actions</span>
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-extrabold text-rose-600 dark:text-rose-400 tracking-tight">
            {stats.needsAttentionCount ?? 0}
          </span>
          <span className="text-sm font-semibold text-rose-600/80 dark:text-rose-400/80">
            {t('facultyPendingUnit')}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 truncate">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-400">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                (stats.needsAttentionCount ?? 0) > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'
              }`}
            />
            {(stats.needsAttentionCount ?? 0) > 0
              ? t('facultyPendingCount', { count: stats.needsAttentionCount ?? 0 })
              : t('facultyPendingEmpty')}
          </span>
        </div>
      </div>
    </section>
  );
});
