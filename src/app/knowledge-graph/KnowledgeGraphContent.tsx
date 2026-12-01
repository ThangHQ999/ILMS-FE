'use client';

import { KnowledgeGraphPageView } from '@/features/knowledge-graph';
import { useDefaultCourse } from './useDefaultCourse';
import { useMasteryOverlay } from './useMasteryOverlay';

/** The graph with the viewer's mastery laid over it. */
export function KnowledgeGraphContent() {
  const isCourseDecided = useDefaultCourse();
  if (!isCourseDecided) return <div aria-busy="true" className="min-h-screen animate-pulse bg-background" />;
  return <KnowledgeGraphPageView useMastery={useMasteryOverlay} />;
}
