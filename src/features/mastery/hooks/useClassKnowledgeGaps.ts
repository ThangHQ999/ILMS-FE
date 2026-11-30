'use client';

import { useQuery } from '@tanstack/react-query';
import { GAP_THRESHOLD, HEATMAP_STALE_TIME, masteryKeys } from '../constants';
import { getClassGaps } from '../services/mastery.service';

export function useClassKnowledgeGaps(classId: string, courseId: string, isEnabled = true) {
  return useQuery({
    queryKey: masteryKeys.gaps(classId, courseId, GAP_THRESHOLD),
    queryFn: () => getClassGaps(classId, courseId, GAP_THRESHOLD),
    enabled: isEnabled && Boolean(classId && courseId),
    staleTime: HEATMAP_STALE_TIME,
    refetchOnWindowFocus: true,
  });
}
