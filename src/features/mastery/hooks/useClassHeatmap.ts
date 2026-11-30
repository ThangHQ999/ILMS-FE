'use client';

import { useQuery } from '@tanstack/react-query';
import { HEATMAP_PAGE_SIZE, HEATMAP_STALE_TIME, masteryKeys } from '../constants';
import { getClassHeatmap } from '../services/mastery.service';

export function useClassHeatmap(
  classId: string,
  courseId: string,
  page: number,
  search: string,
  isEnabled = true
) {
  const params = { classId, courseId, page, size: HEATMAP_PAGE_SIZE, search };
  return useQuery({
    queryKey: masteryKeys.classHeatmap(params),
    queryFn: () => getClassHeatmap(params),
    enabled: isEnabled && Boolean(classId && courseId),
    staleTime: HEATMAP_STALE_TIME,
    refetchOnWindowFocus: true,
    // Paging and searching keep the table on screen; switching scope must not show another class.
    placeholderData: (previous, previousQuery) => {
      const key = previousQuery?.queryKey[2];
      return key?.classId === classId && key.courseId === courseId ? previous : undefined;
    },
  });
}
