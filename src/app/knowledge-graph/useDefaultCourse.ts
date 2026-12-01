'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { getCourseKnowledgeGraphData } from '@/features/knowledge-graph';
import { useCourseClassScopes } from './useMasteryOverlay';

const STORAGE_KEY = 'ilms_graph_course';
/** How many courses are probed for one that has a graph. */
const PROBE_LIMIT = 6;

function remembered(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

async function hasGraph(courseId: string): Promise<boolean> {
  try {
    return (await getCourseKnowledgeGraphData(courseId)).nodes.length > 0;
  } catch {
    return false;
  }
}

/**
 * Mastery needs a course, so a bare `/knowledge-graph` opens one: the last one viewed, else the first
 * that has a graph. Returns false until that is decided; later choices are left to the user.
 */
export function useDefaultCourse(): boolean {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const scopes = useCourseClassScopes();
  const courseId = searchParams.get('courseId');
  const [isResolved, setIsResolved] = useState(() => Boolean(courseId || searchParams.get('materialId')));

  useEffect(() => {
    if (!courseId) return;
    try {
      localStorage.setItem(STORAGE_KEY, courseId);
    } catch {
      // Storage can be blocked; the next visit then picks a course again.
    }
  }, [courseId]);

  useEffect(() => {
    // Pending also covers the moment before the user is known, when the list is not yet requested.
    if (isResolved || scopes.isPending) return;
    let isActive = true;
    const choose = async () => {
      const ids = [...new Set((scopes.data ?? []).map((item) => item.courseId))];
      const last = remembered();
      let chosen = last && ids.includes(last) ? last : null;
      for (const id of chosen ? [] : ids.slice(0, PROBE_LIMIT)) {
        if (await hasGraph(id)) {
          chosen = id;
          break;
        }
      }
      if (!isActive) return;
      if (chosen) {
        const next = new URLSearchParams(searchParams.toString());
        next.set('courseId', chosen);
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
      } else {
        setIsResolved(true);
      }
    };
    void choose();
    return () => {
      isActive = false;
    };
  }, [isResolved, scopes.isPending, scopes.data, searchParams, pathname, router]);

  // The new address is in place, so the page can read it on first render.
  if (!isResolved && courseId) setIsResolved(true);
  return isResolved;
}
