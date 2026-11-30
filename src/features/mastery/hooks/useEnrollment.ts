'use client';

import { useQuery } from '@tanstack/react-query';
import { masteryKeys } from '../constants';
import { getEnrolledCourses, getStudentClasses } from '../services/enrollment.service';

export function useStudentClasses() {
  return useQuery({
    queryKey: masteryKeys.studentClasses(),
    queryFn: getStudentClasses,
    staleTime: 60_000,
  });
}

export function useStudentCourses(classId: string) {
  return useQuery({
    queryKey: masteryKeys.studentCourses(classId),
    queryFn: () => getEnrolledCourses(classId),
    enabled: Boolean(classId),
    staleTime: 60_000,
  });
}
