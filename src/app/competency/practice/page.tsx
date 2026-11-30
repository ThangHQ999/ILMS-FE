'use client';

import { Suspense } from 'react';
import { PracticeHistoryView } from '@/features/mastery';
import Loading from '../loading';
import { StudentShell } from '../StudentShell';

export default function PracticeHistoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <StudentShell>{() => <PracticeHistoryView />}</StudentShell>
    </Suspense>
  );
}
