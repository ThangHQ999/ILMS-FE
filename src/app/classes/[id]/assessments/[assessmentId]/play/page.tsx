'use client';

import { Suspense, use } from 'react';
import { useSearchParams } from 'next/navigation';
import { AssessmentPlayer } from '@/features/assignments';
import { AttemptMasteryChange } from '@/features/mastery';

function PlayRoute({ classId, assessmentId }: { classId: string; assessmentId: string }) {
  const search = useSearchParams();
  const courseId = search.get('courseId');
  return (
    <AssessmentPlayer
      classId={classId}
      assessmentId={assessmentId}
      courseId={courseId}
      renderResultExtras={(attemptId) => (
        <AttemptMasteryChange classId={classId} courseId={courseId} attemptId={attemptId} />
      )}
    />
  );
}

export default function AssessmentPlayPage({ params }: { params: Promise<{ id: string; assessmentId: string }> }) {
  const { id, assessmentId } = use(params);
  return <Suspense fallback={null}><PlayRoute classId={id} assessmentId={assessmentId} /></Suspense>;
}
