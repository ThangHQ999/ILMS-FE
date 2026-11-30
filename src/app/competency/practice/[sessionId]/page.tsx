'use client';

import { Suspense, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { PracticeSessionView } from '@/features/mastery';
import Loading from '../../loading';

export default function PracticePage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) router.replace('/login');
  }, [isLoading, isError, user, router]);

  if (!user) return <Loading />;
  const fullName = `${user.lastName ?? ''} ${user.firstName ?? ''}`.trim();

  return (
    <Suspense fallback={<Loading />}>
      <div className="min-h-screen bg-background">
        {/* Keyed so that "practise again" starts with an empty answer sheet. */}
        <PracticeSessionView key={sessionId} sessionId={sessionId} userFullName={fullName} />
      </div>
    </Suspense>
  );
}
