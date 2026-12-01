'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useClassworkContexts } from '@/features/assignments';
import { PillTabs } from '@/components/shared/PillTabs';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { CloPloMatrixTable } from './CloPloMatrixTable';
import { OutcomeAttainmentDashboard } from './OutcomeAttainmentDashboard';

interface CourseOutcomesPageViewProps {
  courseId: string;
  courseTitle?: string;
  classId?: string;
  userFullName?: string;
  /** The knowledge map belongs to another feature and is composed at route level. */
  renderHeatmap?: (context: { classId: string; courseId: string; courseTitle: string }) => React.ReactNode;
}

export function CourseOutcomesPageView({
  courseId,
  courseTitle = '',
  classId,
  userFullName = '',
  renderHeatmap,
}: CourseOutcomesPageViewProps) {
  const t = useTranslations('assessmentHeatmap');
  const tPage = useTranslations('outcomes.page');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useSidebarCollapsed();
  const [isFocusMode, setIsFocusMode] = useState(false);
  const search = useSearchParams();
  const [activeTab, setActiveTab] = useState<'matrix' | 'heatmap' | 'attainment'>(
    () => {
      const tab = search.get('tab');
      return tab === 'heatmap' || tab === 'attainment' ? tab : 'matrix';
    },
  );
  const [selectedClassId, selectClass] = useState(classId ?? search.get('classId') ?? '');
  const { data: context, isError: isContextError, refetch: refetchContext } = useClassworkContexts(courseId);
  const eligibleClasses = context?.items.filter(item => item.canManage) ?? [];
  const activeClassId = eligibleClasses.some(item => item.classId === selectedClassId)
    ? selectedClassId
    : eligibleClasses.length === 1 ? eligibleClasses[0].classId : '';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <DashboardSidebar
        isFocus={isFocusMode}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-300 ${isFocusMode ? 'pl-20' : isSidebarCollapsed ? 'md:pl-20' : 'md:pl-72'}`}
      >
        <DashboardHeader
          isFocus={isFocusMode}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleMode={() => setIsFocusMode((prev) => !prev)}
          userFullName={userFullName}
          title={tPage('title')}
        />

        <main
          className={`flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pb-8 ${isFocusMode ? 'pt-20' : 'pt-24'} max-w-7xl w-full mx-auto flex flex-col gap-6`}
        >
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border-[3px] border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold break-words">{courseTitle || t('courseOutcomes')}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{tPage('description')}</p>
            </div>
            <Link
              href={`/courses/${courseId}`}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition self-start md:self-auto whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">arrow_back</span>
              <span>{tPage('back')}</span>
            </Link>
          </div>

          <PillTabs
            value={activeTab}
            onChange={setActiveTab}
            tabs={[
              { key: 'matrix', label: tPage('tabMatrix'), icon: 'grid_on' },
              { key: 'attainment', label: tPage('tabAttainment'), icon: 'verified' },
              { key: 'heatmap', label: tPage('tabHeatmap'), icon: 'analytics' },
            ]}
          />

          {activeTab !== 'matrix' && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="outcome-class" className="text-sm font-semibold">{t('class')}</label>
              <select
                id="outcome-class"
                value={activeClassId}
                onChange={(event) => selectClass(event.target.value)}
                className="rounded-full border border-slate-300 dark:border-slate-700 bg-white px-4 py-2 dark:bg-slate-900"
              >
                <option value="">{t('pickScope')}</option>
                {eligibleClasses.map((item) => <option key={item.classId} value={item.classId}>{item.className}</option>)}
              </select>
              {isContextError && (
                <p role="alert">
                  {t('loadError')}{' '}
                  <button type="button" className="underline" onClick={() => void refetchContext()}>{t('retry')}</button>
                </p>
              )}
            </div>
          )}

          {activeTab === 'matrix' && (
            <div className="min-w-0 overflow-x-auto bg-white dark:bg-slate-900 rounded-3xl p-6 border-[3px] border-slate-200 dark:border-slate-800">
              <CloPloMatrixTable courseId={courseId} isTeacher={true} />
            </div>
          )}

          {activeTab === 'attainment' && activeClassId && (
            <OutcomeAttainmentDashboard classId={activeClassId} courseId={courseId} isTeacher={true} />
          )}

          {activeTab === 'heatmap' && activeClassId &&
            renderHeatmap?.({ classId: activeClassId, courseId, courseTitle })}
        </main>
      </div>
    </div>
  );
}
