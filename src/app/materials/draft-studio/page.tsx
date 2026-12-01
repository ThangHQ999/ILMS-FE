'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ReviewJobView } from '@/features/materials';

// The list-style review screen replaced the node-canvas editor on this route.
function DraftStudioPageContent() {
  const jobId = useSearchParams().get('jobId');

  if (!jobId) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-foreground text-center">
        <span className="material-symbols-outlined text-5xl text-amber-500 mb-3">warning</span>
        <h1 className="text-xl font-bold mb-2">Không tìm thấy mã tiến trình tài liệu (jobId)</h1>
        <p className="text-sm text-muted-foreground mb-6 max-w-md">
          Đường dẫn không hợp lệ hoặc thiếu thông tin bản nháp cần duyệt.
        </p>
        <Link
          href="/materials"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground font-bold text-xs"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Quay lại trang Quản lý tài liệu</span>
        </Link>
      </div>
    );
  }

  return <ReviewJobView jobId={jobId} />;
}

export default function DraftStudioPage() {
  return (
    <Suspense fallback={null}>
      <DraftStudioPageContent />
    </Suspense>
  );
}
