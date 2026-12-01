import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

export const COURSE_STATUSES = ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'] as const;
export const COURSE_VISIBILITIES = ['PUBLIC', 'PRIVATE'] as const;

const text = z.string().nullish().transform((value) => value ?? '');

export const editableCourseSchema = z.object({
  id: z.string(),
  courseCode: text,
  name: z.string(),
  description: text,
  visibility: z.enum(COURSE_VISIBILITIES).catch('PUBLIC'),
  status: z.enum(COURSE_STATUSES).catch('DRAFT'),
  backgroundUrl: text,
  ownerId: text,
});

export type EditableCourse = z.infer<typeof editableCourseSchema>;
export type CourseForm = Pick<EditableCourse, 'name' | 'description' | 'visibility' | 'status' | 'backgroundUrl'>;

export interface CourseChanges {
  /** Fields for PUT /courses/{id}; absent when none of them changed. */
  details?: Partial<Pick<CourseForm, 'name' | 'description' | 'visibility' | 'backgroundUrl'>>;
  /** For PATCH /courses/{id}/status. */
  status?: CourseForm['status'];
}

/** Only what the teacher actually changed is sent. An empty background removes the image. */
export function courseChanges(original: CourseForm, form: CourseForm): CourseChanges {
  const details: NonNullable<CourseChanges['details']> = {};
  if (form.name.trim() !== original.name) details.name = form.name.trim();
  if (form.description !== original.description) details.description = form.description;
  if (form.visibility !== original.visibility) details.visibility = form.visibility;
  if (form.backgroundUrl !== original.backgroundUrl) details.backgroundUrl = form.backgroundUrl;
  return {
    ...(Object.keys(details).length > 0 ? { details } : {}),
    ...(form.status !== original.status ? { status: form.status } : {}),
  };
}

export async function getEditableCourse(courseId: string): Promise<EditableCourse> {
  const { data } = await api.get<ApiResponse<unknown>>(`/courses/${courseId}`);
  return editableCourseSchema.parse(data.data);
}

export async function saveCourse(courseId: string, changes: CourseChanges): Promise<void> {
  if (changes.details) await api.put(`/courses/${courseId}`, changes.details);
  if (changes.status) await api.patch(`/courses/${courseId}/status`, { status: changes.status });
}
