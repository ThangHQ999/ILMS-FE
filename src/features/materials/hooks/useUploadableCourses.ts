'use client';

import { useQuery } from '@tanstack/react-query';
import {
  getClassCoursesForBank,
  getManageableCoursesForBank,
  getTeacherClassesForBank,
} from '@/features/assignments/services/question-bank.service';

type CourseOption = Awaited<ReturnType<typeof getClassCoursesForBank>>[number];

/** Courses the backend accepts an ingestion upload for: taught ones, or all of them for an admin. */
export async function getUploadableCourses(userId: string, isAdmin: boolean): Promise<CourseOption[]> {
  if (isAdmin) return getManageableCoursesForBank(userId, true);
  const classes = await getTeacherClassesForBank();
  // One class failing to load must not hide the courses of the others.
  const results = await Promise.allSettled(classes.map((item) => getClassCoursesForBank(item.id)));
  if (classes.length > 0 && results.every((result) => result.status === 'rejected')) {
    throw (results[0] as PromiseRejectedResult).reason;
  }
  const byId = new Map<string, CourseOption>();
  for (const result of results) {
    if (result.status === 'fulfilled') for (const course of result.value) byId.set(course.id, course);
  }
  return [...byId.values()];
}

export function useUploadableCourses(userId: string | undefined, isAdmin: boolean) {
  return useQuery({
    queryKey: ['materials-ingestion', 'uploadable-courses', userId, isAdmin],
    queryFn: () => getUploadableCourses(userId!, isAdmin),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}
