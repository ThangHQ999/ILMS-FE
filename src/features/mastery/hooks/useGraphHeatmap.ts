'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/types/common';
import { HEATMAP_STALE_TIME, masteryKeys } from '../constants';
import { getGraphHeatmap, getMasteryDelta } from '../services/mastery.service';

export function useGraphHeatmap(
  courseId: string,
  classId: string,
  studentId: string | null,
  isEnabled = true
) {
  return useQuery({
    queryKey: masteryKeys.graph(courseId, classId, studentId),
    queryFn: () => getGraphHeatmap(courseId, classId, studentId),
    enabled: isEnabled && Boolean(courseId && classId),
    staleTime: HEATMAP_STALE_TIME,
    // 404 means the course has no published graph; asking again only delays saying so.
    retry: (failures, error) => !(error instanceof ApiError && error.httpStatus === 404) && failures < 2,
  });
}

export function useMasteryDelta(classId: string, attemptId: string) {
  return useQuery({
    queryKey: masteryKeys.delta(classId, attemptId),
    queryFn: () => getMasteryDelta(classId, attemptId),
    enabled: Boolean(classId && attemptId),
    staleTime: HEATMAP_STALE_TIME,
    retry: false,
  });
}
