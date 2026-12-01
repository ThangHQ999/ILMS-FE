'use client';

import { useClassworkContexts } from '@/features/assignments';
import { CourseCloTab } from '@/features/outcomes';

/** Route-level composition: who teaches the course is known by the assignments feature. */
export function CloSlot({ courseId, canEditCourse }: { courseId: string; canEditCourse: boolean }) {
  const { data } = useClassworkContexts(courseId);
  const teaches = data?.items.some((item) => item.canManage) ?? false;
  return <CourseCloTab courseId={courseId} canEdit={canEditCourse || teaches} />;
}
