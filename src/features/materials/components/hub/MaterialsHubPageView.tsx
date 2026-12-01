'use client';

import React, { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { useUserRole } from '@/hooks/useUserRole';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { useIngestionJobsList, useUploadIngestionMaterialMutation } from '../../hooks/useIngestionJobs';
import { useUploadableCourses } from '../../hooks/useUploadableCourses';
import { visibleJobs } from '../../utils/job-list';
import { DirectUploadModal } from './DirectUploadModal';
import { JobDetail } from './JobDetail';
import { JobList } from './JobList';

export function MaterialsHubPageView() {
  const t = useTranslations('materialsHub');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isAdmin } = useUserRole();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useSidebarCollapsed();
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const { jobs, isLoading, isError, refetch } = useIngestionJobsList();
  const upload = useUploadIngestionMaterialMutation();
  const courses = useUploadableCourses(user?.id, isAdmin);
  // Teaching is decided by class membership, not by what the email address looks like.
  const canUpload = isAdmin || Boolean(courses.data?.length);

  // A chosen document lives in the URL. Without one, wide screens preview the first to review.
  const chosenJobId = searchParams.get('jobId');
  const selectedJobId = chosenJobId ?? visibleJobs(jobs, 'all', '')[0]?.jobId ?? null;

  const choose = (jobId: string | null) => {
    const next = new URLSearchParams(searchParams.toString());
    if (jobId) next.set('jobId', jobId);
    else next.delete('jobId');
    next.delete('tab');
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const submitUpload = (form: FormData) =>
    upload.mutate(form, {
      onSuccess: (created) => {
        setIsUploadOpen(false);
        toast.success(t('upload.queued'));
        choose(created.jobId);
      },
      onError: (failure) => toast.error(failure instanceof Error ? failure.message : t('upload.failed')),
    });

  const userFullName = user?.firstName || user?.lastName ? `${user.lastName || ''} ${user.firstName || ''}`.trim() : '';

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardSidebar
        isFocus={isFocusMode}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((previous) => !previous)}
      />

      <div className={`transition-all duration-300 ${isFocusMode ? 'pl-20' : isSidebarCollapsed ? 'md:pl-20' : 'md:pl-64'}`}>
        <DashboardHeader
          isFocus={isFocusMode}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleMode={() => setIsFocusMode((previous) => !previous)}
          userFullName={userFullName}
          title={t('title')}
        />

        {/* On wide screens the page does not scroll; the list and the detail each do. */}
        <main className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-4 pb-6 pt-24 sm:px-6 lg:h-screen">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">{t('title')}</h1>
              <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
            </div>
            {canUpload && (
              <button type="button" onClick={() => setIsUploadOpen(true)} className="whitespace-nowrap rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                {t('upload.open')}
              </button>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
            <JobList
              jobs={jobs}
              selectedJobId={selectedJobId}
              onSelect={choose}
              isLoading={isLoading}
              isError={isError}
              onRetry={() => void refetch()}
              className={`w-full lg:flex lg:w-80 lg:shrink-0 ${chosenJobId ? 'hidden' : 'flex'}`}
            />
            <div className={`min-h-0 min-w-0 flex-1 flex-col lg:flex ${chosenJobId ? 'flex' : 'hidden'}`}>
              {selectedJobId ? (
                <JobDetail
                  key={selectedJobId}
                  jobId={selectedJobId}
                  summary={jobs.find((job) => job.jobId === selectedJobId)}
                  onBack={() => choose(null)}
                />
              ) : (
                <p className="flex flex-1 items-center justify-center rounded-3xl bg-surface p-10 text-center text-sm text-muted-foreground">
                  {t('detail.none')}
                </p>
              )}
            </div>
          </div>
        </main>
      </div>

      <DirectUploadModal
        isOpen={isUploadOpen}
        courses={courses.data ?? []}
        courseRequired={!isAdmin}
        isSubmitting={upload.isPending}
        onClose={() => setIsUploadOpen(false)}
        onSubmit={submitUpload}
      />
    </div>
  );
}
