'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ReviewJobView, ReviewPreviewView } from '@/features/materials';

// A try-out beside the current draft studio: sample data, or a real draft when `?jobId=` is given.
function Content() {
  const jobId = useSearchParams().get('jobId');
  return jobId ? <ReviewJobView jobId={jobId} /> : <ReviewPreviewView />;
}

export default function MaterialsReviewPreviewPage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  );
}
