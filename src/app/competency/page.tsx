'use client';

import { Suspense } from 'react';
import { MyMasteryPageView } from '@/features/mastery';
import { StudentShell } from './StudentShell';
import Loading from './loading';

export default function CompetencyPage() {
  return (
    <Suspense fallback={<Loading />}>
      <StudentShell>{(user) => <MyMasteryPageView userId={user.id} />}</StudentShell>
    </Suspense>
  );
}
