/**
 * Classes the current user takes part in, for the tutor's class picker. The feature reads them itself
 * because features must not import each other.
 */
import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

const classSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  title: z.string().nullish(),
  status: z.string().nullish(),
});

const courseSchema = z.object({
  courseCode: z.string().nullish(),
  code: z.string().nullish(),
  status: z.string().nullish(),
});

export interface TutorClass {
  id: string;
  name: string;
}

function listOf(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  return z.object({ items: z.array(z.unknown()) }).parse(raw).items;
}

export async function getTutorClasses(): Promise<TutorClass[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/classes', { params: { page: 0, size: 100 } });
  return z
    .array(classSchema)
    .parse(listOf(data.data))
    .filter((item) => item.status?.toUpperCase() !== 'ARCHIVED')
    .map((item) => ({ id: item.id, name: item.title || item.name || item.id }));
}

/** The tutor narrows its material search by course code; `null` means no restriction. */
export async function getClassSubjectCode(classId: string): Promise<string | null> {
  const { data } = await api.get<ApiResponse<unknown>>(`/classes/${classId}/courses`);
  const course = z
    .array(courseSchema)
    .parse(listOf(data.data))
    .find((item) => item.status !== 'PENDING' && (item.courseCode || item.code));
  return course?.courseCode || course?.code || null;
}
