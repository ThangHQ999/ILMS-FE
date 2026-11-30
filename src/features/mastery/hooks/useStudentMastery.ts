'use client';

import { useQuery } from '@tanstack/react-query';
import { HEATMAP_STALE_TIME, masteryKeys } from '../constants';
import { getStudentMastery } from '../services/mastery.service';

export function useStudentMastery(classId: string, studentId: string | null, courseId: string) {
  return useQuery({
    queryKey: masteryKeys.student(classId, studentId ?? '', courseId),
    queryFn: () => getStudentMastery(classId, studentId ?? '', courseId),
    enabled: Boolean(classId && studentId && courseId),
    staleTime: HEATMAP_STALE_TIME,
  });
}
