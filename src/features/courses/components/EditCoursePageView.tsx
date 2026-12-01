'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { useUserRole } from '@/hooks/useUserRole';
import { uploadImage } from '@/lib/upload';
import { courseKeys } from '../constants';
import {
  COURSE_STATUSES, COURSE_VISIBILITIES, courseChanges, getEditableCourse, saveCourse,
  type CourseForm, type EditableCourse,
} from '../services/course-edit.service';

const card = 'rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none';
const field = 'w-full rounded-2xl bg-background px-4 py-2.5 text-sm text-foreground';
const MAX_NAME = 255;

export function EditCoursePageView({ courseId, userFullName = '' }: { courseId: string; userFullName?: string }) {
  const t = useTranslations('courses.edit');
  const [isCollapsed, setIsCollapsed] = useSidebarCollapsed();
  const { user, isAdmin } = useUserRole();
  const query = useQuery({
    queryKey: ['courses', 'editable', courseId],
    queryFn: () => getEditableCourse(courseId),
    retry: false,
  });
  const course = query.data;
  // The server decides again on save; this only spares someone from filling in a form they cannot send.
  const isAllowed = Boolean(course && user && (isAdmin || !course.ownerId || course.ownerId === String(user.id)));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardSidebar isFocus={false} isCollapsed={isCollapsed} onToggleCollapse={() => setIsCollapsed(!isCollapsed)} />
      <DashboardHeader
        isFocus={false}
        showFocusMode={false}
        isSidebarCollapsed={isCollapsed}
        onToggleMode={() => {}}
        userFullName={userFullName}
        title={t('title')}
      />
      <main className={`mx-auto max-w-4xl space-y-6 px-4 pb-16 pt-24 sm:px-8 ${isCollapsed ? 'md:pl-24' : 'md:pl-72'} md:max-w-6xl`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="min-w-0 break-words text-2xl font-bold">{t('title')}</h1>
          <Link href={`/courses/${courseId}`} className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-secondary px-4 py-2 text-sm font-semibold">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            {t('back')}
          </Link>
        </div>

        {query.isPending && <div role="status" aria-label={t('loading')} className="h-80 animate-pulse rounded-3xl bg-surface" />}
        {query.isError && (
          <div role="alert" className={card}>
            <p className="text-sm">{t('loadError')}</p>
            <button type="button" onClick={() => void query.refetch()} className="mt-3 rounded-full bg-primary-container px-4 py-2 text-sm font-bold text-primary-on-container">
              {t('retry')}
            </button>
          </div>
        )}
        {course && user && !isAllowed && <p role="alert" className={card}>{t('forbidden')}</p>}
        {course && isAllowed && <CourseFormCard key={course.id} course={course} />}
      </main>
    </div>
  );
}

function CourseFormCard({ course }: { course: EditableCourse }) {
  const t = useTranslations('courses.edit');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CourseForm>({
    name: course.name,
    description: course.description,
    visibility: course.visibility,
    status: course.status,
    backgroundUrl: course.backgroundUrl,
  });
  const [isUploading, setIsUploading] = useState(false);
  const changes = courseChanges(course, form);
  const hasChanges = Boolean(changes.details || changes.status);
  const isNameMissing = form.name.trim() === '';
  const set = <K extends keyof CourseForm>(key: K, value: CourseForm[K]) => setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation({
    mutationFn: () => saveCourse(course.id, changes),
    onSuccess: () => {
      toast.success(t('saved'));
      void queryClient.invalidateQueries({ queryKey: courseKeys.detail(course.id) });
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      router.push(`/courses/${course.id}`);
    },
    // One of the two calls may have gone through, so read the course again.
    onError: () => {
      toast.error(t('saveError'));
      void queryClient.invalidateQueries({ queryKey: ['courses', 'editable', course.id] });
    },
  });

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setIsUploading(true);
    try {
      set('backgroundUrl', (await uploadImage(file, 'ilms/courses')).url);
    } catch {
      toast.error(t('uploadError'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form
      className="grid gap-6 lg:grid-cols-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (hasChanges && !isNameMissing) save.mutate();
      }}
    >
      <div className={`${card} space-y-5 lg:col-span-2`}>
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">{t('name')}</span>
          <input value={form.name} maxLength={MAX_NAME} onChange={(event) => set('name', event.target.value)} aria-invalid={isNameMissing} className={field} />
          {isNameMissing && <span role="alert" className="text-xs text-destructive-foreground">{t('nameRequired')}</span>}
        </label>
        <div className="space-y-1.5">
          <span className="text-sm font-semibold">{t('code')}</span>
          <p className={`${field} font-mono text-muted-foreground`}>{course.courseCode || '—'}</p>
          <span className="text-xs text-muted-foreground">{t('codeHint')}</span>
        </div>
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">{t('description')}</span>
          <textarea value={form.description} onChange={(event) => set('description', event.target.value)} rows={6} className={field} />
        </label>
        <div className="space-y-2">
          <span className="text-sm font-semibold">{t('background')}</span>
          <div className="flex h-40 items-center justify-center overflow-hidden rounded-2xl bg-background">
            {form.backgroundUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- the host of uploaded images is not fixed
              <img src={form.backgroundUrl} alt={t('backgroundAlt')} className="h-full w-full object-cover" />
            ) : (
              <span className="text-sm text-muted-foreground">{t('noBackground')}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="cursor-pointer rounded-full bg-info px-4 py-2 text-sm font-semibold text-info-foreground focus-within:ring-2 focus-within:ring-ring">
              {isUploading ? t('uploading') : t('chooseImage')}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={isUploading}
                className="sr-only"
                onChange={(event) => {
                  void upload(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </label>
            {form.backgroundUrl && (
              <button type="button" onClick={() => set('backgroundUrl', '')} className="rounded-full bg-secondary px-4 py-2 text-sm font-semibold">
                {t('removeImage')}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <fieldset className={`${card} space-y-3`}>
          <legend className="sr-only">{t('status')}</legend>
          <p className="text-sm font-semibold" aria-hidden="true">{t('status')}</p>
          {COURSE_STATUSES.map((status) => (
            <label key={status} className={`block cursor-pointer rounded-2xl p-3 ${form.status === status ? 'bg-info text-info-foreground' : 'bg-background'}`}>
              <input type="radio" name="status" className="mr-2" checked={form.status === status} onChange={() => set('status', status)} />
              <span className="text-sm font-semibold">{t(`statuses.${status}`)}</span>
              <span className="mt-1 block text-xs">{t(`statusHints.${status}`)}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className={`${card} space-y-3`}>
          <legend className="sr-only">{t('visibility')}</legend>
          <p className="text-sm font-semibold" aria-hidden="true">{t('visibility')}</p>
          {COURSE_VISIBILITIES.map((visibility) => (
            <label key={visibility} className={`block cursor-pointer rounded-2xl p-3 ${form.visibility === visibility ? 'bg-info text-info-foreground' : 'bg-background'}`}>
              <input type="radio" name="visibility" className="mr-2" checked={form.visibility === visibility} onChange={() => set('visibility', visibility)} />
              <span className="text-sm font-semibold">{t(`visibilities.${visibility}`)}</span>
              <span className="mt-1 block text-xs">{t(`visibilityHints.${visibility}`)}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="flex flex-wrap justify-end gap-3 lg:col-span-3">
        <Link href={`/courses/${course.id}`} className="rounded-full bg-secondary px-5 py-2.5 text-sm font-semibold">{t('cancel')}</Link>
        <button
          type="submit"
          disabled={!hasChanges || isNameMissing || isUploading || save.isPending}
          className="rounded-full bg-primary-container px-6 py-2.5 text-sm font-bold text-primary-on-container disabled:opacity-50"
        >
          {save.isPending ? t('saving') : t('save')}
        </button>
      </div>
    </form>
  );
}
