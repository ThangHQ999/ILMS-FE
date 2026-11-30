/**
 * Classes and courses the current user studies. The mastery feature reads them itself because
 * features must not import each other.
 */
import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

const classSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  title: z.string().nullish(),
  status: z.string().nullish(),
  teachingRole: z.string().nullish(),
});

const courseSchema = z.object({
  courseId: z.string().nullish(),
  id: z.string().nullish(),
  courseTitle: z.string().nullish(),
  courseName: z.string().nullish(),
  title: z.string().nullish(),
  name: z.string().nullish(),
  courseCode: z.string().nullish(),
  status: z.string().nullish(),
});

export interface EnrolledClass {
  id: string;
  name: string;
  isArchived: boolean;
}

export interface EnrolledCourse {
  id: string;
  name: string;
}

function listOf(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  const page = z.object({ items: z.array(z.unknown()) }).safeParse(raw);
  return page.success ? page.data.items : [];
}

/** Only classes where the caller is a student: teachers use the class knowledge map instead. */
export async function getStudentClasses(): Promise<EnrolledClass[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/classes', {
    params: { page: 0, size: 100 },
  });
  return z
    .array(classSchema)
    .parse(listOf(data.data))
    .filter((item) => (item.teachingRole ?? 'STUDENT').toUpperCase() === 'STUDENT')
    .map((item) => ({
      id: item.id,
      name: item.title || item.name || item.id,
      isArchived: item.status === 'ARCHIVED',
    }));
}

export async function getEnrolledCourses(classId: string): Promise<EnrolledCourse[]> {
  const { data } = await api.get<ApiResponse<unknown>>(`/classes/${classId}/courses`);
  return z
    .array(courseSchema)
    .parse(listOf(data.data))
    .filter((item) => item.status !== 'PENDING')
    .flatMap((item) => {
      const id = item.courseId ?? item.id;
      const name =
        item.courseTitle ?? item.courseName ?? item.title ?? item.name ?? item.courseCode;
      return id ? [{ id, name: name || id }] : [];
    });
}
