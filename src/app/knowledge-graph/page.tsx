'use client';

import React, { Suspense, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCurrentUser } from '@/features/auth';

// Uses the mastery feature, which only the route may combine with the graph.
const KnowledgeGraphContent = dynamic(
  () => import('./KnowledgeGraphContent').then((mod) => mod.KnowledgeGraphContent),
  { ssr: false },
);

export default function KnowledgeGraphPage() {
  const router = useRouter();
  const tx = useTranslations('knowledgeGraph.ui');
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace('/login');
    }
  }, [isLoading, isError, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E1E5EA] dark:bg-[#131314]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent dark:border-blue-400 dark:border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500 dark:text-[#C4C7C5]">
            {tx('checkingSession')}
          </p>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return null;
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#E1E5EA] dark:bg-[#131314] animate-pulse" />
      }
    >
      <KnowledgeGraphContent />
    </Suspense>
  );
}
