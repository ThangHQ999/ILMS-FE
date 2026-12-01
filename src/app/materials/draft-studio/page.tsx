'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDraftAutosave, useIngestionJobDetail } from '@/features/materials';
import { DraftGraphEditor, DraftSaveStatus } from '@/features/materials';

function DraftStudioPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const jobId = searchParams.get('jobId');

  const { data: job, isLoading: isJobLoading, isError: isJobError, refetch } = useIngestionJobDetail(jobId);
  const autosave = useDraftAutosave(job, refetch);
  const activeDraft = autosave.draft;

  if (!jobId) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-center p-6 text-white text-center">
        <span className="material-symbols-outlined text-5xl text-amber-500 mb-3">warning</span>
        <h1 className="text-xl font-bold mb-2">Không tìm thấy mã tiến trình tài liệu (jobId)</h1>
        <p className="text-sm text-slate-400 mb-6 max-w-md">
          Đường dẫn không hợp lệ hoặc thiếu thông tin phiên bản đồ thị bản nháp cần chỉnh sửa.
        </p>
        <Link
          href="/materials"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors shadow-lg"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Quay lại trang Quản lý tài liệu</span>
        </Link>
      </div>
    );
  }

  // The local copy is filled one render after the job arrives.
  if (isJobLoading || (job?.draft && !activeDraft)) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-center text-white space-y-3">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-300 font-medium">Đang tải toàn bộ dữ liệu Đồ thị bản nháp Studio...</p>
      </div>
    );
  }

  if (isJobError || !job || !activeDraft) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-center p-6 text-white text-center">
        <span className="material-symbols-outlined text-5xl text-rose-500 mb-3">error</span>
        <h1 className="text-xl font-bold mb-2">Không thể tải đồ thị bản nháp</h1>
        <p className="text-sm text-slate-400 mb-6 max-w-md">
          Tiến trình tài liệu hoặc bản nháp không tồn tại, hoặc bạn không có quyền truy cập.
        </p>
        <button
          type="button"
          onClick={() => router.push(`/materials?jobId=${jobId}`)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors border border-slate-700 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Quay lại Quản lý tài liệu</span>
        </button>
      </div>
    );
  }

  return (
    <main className="w-screen h-screen overflow-hidden bg-[#0B0F19] select-none">
      <DraftGraphEditor
        key={`dedicated-${job.jobId}`}
        jobId={job.jobId}
        revisionId={activeDraft.id}
        jobStatus={job.status}
        courseId={job.courseId}
        courseTitle={job.courseTitle ?? undefined}
        text={autosave.text}
        editable={autosave.editable}
        onChange={autosave.setText}
        isDedicatedRoute={true}
        onExitDedicatedRoute={() => router.push(`/materials?jobId=${job.jobId}`)}
      />
      {/* Above the editor's full-screen layer, below its dialogs. */}
      {autosave.editable && (
        <div className="fixed bottom-4 left-1/2 z-[101] -translate-x-1/2 rounded-full bg-surface px-4 py-2 shadow-sm">
          <DraftSaveStatus autosave={autosave} />
        </div>
      )}
    </main>
  );
}

export default function DraftStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center text-white">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <DraftStudioPageContent />
    </Suspense>
  );
}
