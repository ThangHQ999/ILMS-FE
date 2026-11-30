'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useStudentMastery } from '../../hooks/useStudentMastery';
import type { PreviewState } from '../../utils/matrix-state';
import { MasteryError } from '../shared/MasteryStates';
import { StudentMasteryContent } from './StudentMasteryContent';

export interface DrawerSelection {
  studentId: string;
  studentName: string;
  conceptId: string | null;
}

interface StudentMasteryDrawerProps {
  classId: string;
  courseId: string;
  selection: DrawerSelection;
  preview: PreviewState;
  onClose: () => void;
}

export function StudentMasteryDrawer({
  classId,
  courseId,
  selection,
  preview,
  onClose,
}: StudentMasteryDrawerProps) {
  const t = useTranslations('mastery');
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const query = useStudentMastery(classId, selection.studentId, courseId);

  // A native modal dialog supplies the focus trap and makes the page behind it inert.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  const isLoading = preview === 'loading' || (!query.data && !query.isError);
  const isFailed = preview === 'error' || (!query.data && query.isError);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // The dialog box has no padding, so a click on the dialog itself is a backdrop click.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-0 ml-auto h-[100dvh] max-h-[100dvh] w-full max-w-xl bg-surface p-0 text-foreground backdrop:bg-black/40 sm:rounded-l-3xl"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-3 p-6 pb-4">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{t('drawer.title')}</p>
            <h2 id={titleId} className="truncate text-lg font-semibold">
              {selection.studentName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('drawer.close')}
            className="rounded-full p-2 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span aria-hidden="true" className="material-symbols-outlined">close</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-8">
          <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
            {t('teacher.unreleasedNote')}
          </p>
          {isFailed ? (
            <MasteryError title={t('errors.studentTitle')} error={query.error} onRetry={() => void query.refetch()} />
          ) : isLoading || !query.data ? (
            <div role="status" aria-label={t('states.loading')} className="space-y-3">
              <span className="block h-24 animate-pulse rounded-3xl bg-muted" />
              {[0, 1, 2, 3].map((row) => (
                <span key={row} className="block h-10 animate-pulse rounded-full bg-muted" />
              ))}
            </div>
          ) : (
            <div className={query.isFetching ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
              <StudentMasteryContent
                key={`${selection.studentId}:${selection.conceptId ?? ''}`}
                data={query.data}
                initialConceptId={selection.conceptId}
              />
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
