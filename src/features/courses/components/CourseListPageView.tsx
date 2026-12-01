'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { DashboardSidebar, DashboardHeader } from '@/features/dashboard';
import { useCurrentUser } from '@/features/auth';
import { useClasses } from '@/features/classes';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { CustomSelect, EmptyState, ErrorState, Button, type CustomSelectOption } from '@/components/shared';
import { useMyClassCourses } from '../hooks/useCourse';
import { MyCourseCard } from './MyCourseCard';

const PAGE_SIZE = 12;

export function CourseListPageView() {
  const t = useTranslations('courses.myCourses');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useSidebarCollapsed();
  const { data: currentUser } = useCurrentUser();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: classesData } = useClasses({
    status: 'ACTIVE',
    role: 'ALL',
    page: 0,
    size: 100,
  });

  const filters = useMemo(
    () => ({
      classId: selectedClassId !== 'ALL' ? selectedClassId : undefined,
      search: debouncedSearch || undefined,
      status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
      page,
      size: PAGE_SIZE,
    }),
    [selectedClassId, debouncedSearch, selectedStatus, page]
  );

  const {
    data: coursesPage,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useMyClassCourses(filters);

  const classOptions: CustomSelectOption<string>[] = useMemo(() => {
    const base: CustomSelectOption<string>[] = [
      { value: 'ALL', label: t('filterClassAll'), icon: 'school' },
    ];
    const seen = new Set<string>();
    for (const cls of classesData?.items ?? []) {
      if (!cls.id || seen.has(cls.id)) continue;
      seen.add(cls.id);
      const code = cls.classCode || cls.enrollmentKey;
      base.push({
        value: cls.id,
        label: cls.name || cls.title || code || cls.id,
        sublabel: code || undefined,
      });
    }
    return base;
  }, [classesData?.items, t]);

  const statusOptions: CustomSelectOption<string>[] = useMemo(
    () => [
      { value: 'ALL', label: t('filterStatusAll') },
      { value: 'PUBLISHED', label: t('filterStatusPublished') },
      { value: 'DRAFT', label: t('filterStatusDraft') },
    ],
    [t]
  );

  const handleClassChange = useCallback((value: string) => {
    setSelectedClassId(value);
    setPage(0);
  }, []);

  const handleStatusChange = useCallback((value: string) => {
    setSelectedStatus(value);
    setPage(0);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedClassId('ALL');
    setSelectedStatus('ALL');
    setPage(0);
  }, []);

  const items = coursesPage?.items ?? [];
  const totalElements = coursesPage?.totalElements ?? 0;
  const totalPages = coursesPage?.totalPages ?? 0;
  const hasActiveFilters = Boolean(
    debouncedSearch || selectedClassId !== 'ALL' || selectedStatus !== 'ALL'
  );

  const userFullName = currentUser
    ? [currentUser.lastName, currentUser.middleName, currentUser.firstName]
        .filter((part): part is string => Boolean(part && part.trim()))
        .join(' ') || currentUser.email
    : undefined;

  return (
    <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19] text-gray-900 dark:text-[#E3E3E3] flex flex-col font-sans transition-colors duration-200">
      <DashboardSidebar
        isFocus={false}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      <DashboardHeader
        isFocus={false}
        showFocusMode={false}
        showRoleSwitcher={false}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleMode={() => {}}
        userFullName={userFullName}
      />

      <main
        className={`flex-1 transition-all duration-300 pl-0 ${
          isSidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        <div className="pt-20 pb-16 px-4 sm:px-8 max-w-[1600px] w-full mx-auto space-y-6">
          {/* Hero / Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#1E1F20] rounded-2xl border border-slate-200/80 dark:border-slate-800 px-6 py-5 shadow-2xs">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">menu_book</span>
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {t('pageTitle')}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    {t('pageSubtitle')}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">
                <span className="material-symbols-outlined text-[15px]">auto_stories</span>
                {t('countLabel', { count: totalElements })}
              </span>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="bg-white dark:bg-[#1E1F20] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <span className="material-symbols-outlined text-[19px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                  aria-label="Clear search"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center gap-3 shrink-0">
              <CustomSelect
                value={selectedClassId}
                onChange={handleClassChange}
                options={classOptions}
                className="w-full sm:w-64"
              />

              <CustomSelect
                value={selectedStatus}
                onChange={handleStatusChange}
                options={statusOptions}
                className="w-full sm:w-48"
              />

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleClearFilters}
                  className="shrink-0 text-xs"
                >
                  <span className="material-symbols-outlined text-[16px] mr-1">filter_alt_off</span>
                  {t('clearFilters')}
                </Button>
              )}
            </div>
          </div>

          {/* Content Area */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-80 rounded-2xl bg-white dark:bg-[#1E1F20] border border-slate-200/80 dark:border-slate-800 overflow-hidden animate-pulse flex flex-col"
                >
                  <div className="h-32 bg-slate-200 dark:bg-slate-800" />
                  <div className="p-5 space-y-3 flex-1">
                    <div className="h-5 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />
                    <div className="h-5 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800" />
                    <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                    <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              title={t('errorTitle')}
              description={t('errorDescription')}
              error={error}
              onRetry={() => refetch()}
              retryLabel={t('retry')}
            />
          ) : items.length === 0 ? (
            <EmptyState
              variant={hasActiveFilters ? 'not-found' : 'zero-data'}
              title={hasActiveFilters ? t('emptyFilteredTitle') : t('emptyTitle')}
              description={hasActiveFilters ? t('emptyFilteredDescription') : t('emptyDescription')}
              onReset={hasActiveFilters ? handleClearFilters : undefined}
              resetLabel={t('clearFilters')}
            />
          ) : (
            <>
              <div
                className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 transition-opacity duration-200 ${
                  isFetching ? 'opacity-70' : 'opacity-100'
                }`}
              >
                {items.map((course) => (
                  <MyCourseCard
                    key={`${course.classId}-${course.id}`}
                    course={course}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between gap-4 pt-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('paginationShowing', {
                      page: page + 1,
                      totalPages,
                    })}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={page <= 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                    >
                      {t('prevPage')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={Boolean(coursesPage?.isLast) || page + 1 >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      {t('nextPage')}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
