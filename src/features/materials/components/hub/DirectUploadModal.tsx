'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CustomSelect } from '@/components/shared';

export interface UploadCourseOption {
  id: string;
  title: string;
  code?: string;
}

interface DirectUploadModalProps {
  isOpen: boolean;
  courses: UploadCourseOption[];
  /** Only an admin may upload a material that belongs to no course. */
  courseRequired: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => void;
}

const FIELD = 'w-full rounded-full bg-background px-4 py-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring';
const LABEL = 'block text-xs font-semibold text-muted-foreground';

export function DirectUploadModal({ isOpen, ...props }: DirectUploadModalProps) {
  // Unmounting on close clears the previous file and fields.
  return isOpen ? <UploadForm {...props} /> : null;
}

function UploadForm({ courses, courseRequired, isSubmitting, onClose, onSubmit }: Omit<DirectUploadModalProps, 'isOpen'>) {
  const t = useTranslations('materialsHub.upload');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [courseId, setCourseId] = useState('');
  const [error, setError] = useState('');

  const selectCourse = (id: string) => {
    setCourseId(id);
    const course = courses.find((item) => item.id === id);
    if (course && !subject.trim()) setSubject(course.title.slice(0, 100));
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = !file
      ? 'missingFile'
      : !title.trim()
        ? 'missingTitle'
        : courseRequired && !courseId
          ? 'missingCourse'
          : !subject.trim()
            ? 'missingSubject'
            : null;
    if (problem || !file) {
      setError(t(problem ?? 'missingFile'));
      return;
    }
    const form = new FormData();
    form.append('file', file);
    form.append('title', title.trim());
    form.append('subject', subject.trim());
    if (courseId) form.append('courseId', courseId);
    onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="upload-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-surface p-6 text-foreground">
        <h2 id="upload-title" className="text-lg font-bold">
          {t('title')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('description')}</p>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block space-y-1.5">
            <span className={LABEL}>{t('file')}</span>
            <input
              type="file"
              accept=".pdf,.docx,.pptx,.txt,.md,.py,.js,.ts,.java,.go,.sql"
              className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-xs file:font-semibold file:text-primary-foreground"
              onChange={(event) => {
                const picked = event.target.files?.[0] ?? null;
                setFile(picked);
                if (picked && !title.trim()) setTitle(picked.name);
                setError('');
              }}
            />
            <span className="block text-xs text-muted-foreground">{t('formats')}</span>
          </label>

          <label className="block space-y-1.5">
            <span className={LABEL}>{t('name')}</span>
            <input className={FIELD} value={title} maxLength={255} onChange={(event) => setTitle(event.target.value)} />
          </label>

          <div className="space-y-1.5">
            <span className={LABEL}>{courseRequired ? t('course') : t('courseOptional')}</span>
            <CustomSelect<string>
              value={courseId}
              onChange={selectCourse}
              options={[
                { value: '', label: courseRequired ? t('chooseCourse') : t('noCourse') },
                ...courses.map((course) => ({
                  value: course.id,
                  label: course.code ? `${course.title} (${course.code})` : course.title,
                })),
              ]}
            />
          </div>

          <label className="block space-y-1.5">
            <span className={LABEL}>{t('subject')}</span>
            <input className={FIELD} value={subject} maxLength={100} onChange={(event) => setSubject(event.target.value)} />
          </label>

          {error && (
            <p role="alert" className="rounded-3xl bg-destructive px-4 py-2 text-sm text-destructive-foreground">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="rounded-full bg-muted px-5 py-2.5 text-sm font-semibold text-muted-foreground whitespace-nowrap">
              {t('cancel')}
            </button>
            <button type="submit" disabled={isSubmitting} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground whitespace-nowrap disabled:opacity-50">
              {isSubmitting ? t('submitting') : t('submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
