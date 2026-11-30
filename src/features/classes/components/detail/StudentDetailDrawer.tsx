'use client';

import React, { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { getStudentScores, type StudentScores } from '../../services/class-detail.service';
import type { ClassMember } from '../../schemas/class-detail.schema';

interface StudentDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  student: ClassMember | null;
  classId?: string;
  classCode?: string;
  /** Owner or teacher of the class: may see scores and remove members. */
  canManage: boolean;
  onSendMessage?: (student: ClassMember) => void;
  onUnenroll?: (student: ClassMember) => void;
}

export function StudentDetailDrawer({ isOpen, student, classId, canManage, ...props }: StudentDetailDrawerProps) {
  const showScores = Boolean(
    isOpen && canManage && classId && student?.role === 'STUDENT' && student.status !== 'PENDING'
  );
  const scores = useQuery({
    queryKey: ['class-detail', classId, 'student-scores', student?.id],
    queryFn: () => getStudentScores(classId!, student!.id),
    enabled: showScores,
    retry: false,
  });

  if (!isOpen || !student) return null;

  return (
    <StudentDetailCard
      // Remount per person so an open confirmation never carries over.
      key={student.id}
      {...props}
      student={student}
      canManage={canManage}
      scores={showScores ? { data: scores.data, isError: scores.isError, retry: () => void scores.refetch() } : null}
    />
  );
}

export interface StudentDetailCardProps
  extends Pick<StudentDetailDrawerProps, 'onClose' | 'classCode' | 'canManage' | 'onSendMessage' | 'onUnenroll'> {
  student: ClassMember;
  /** `null` when scores do not apply to this member or viewer. `data` undefined means still loading. */
  scores: { data: StudentScores | null | undefined; isError: boolean; retry: () => void } | null;
}

const CARD = 'rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] p-4';
const LABEL = 'text-[11px] font-medium uppercase text-gray-500 dark:text-[#8E918F]';

/** Server times carry no zone; the backend works in Vietnam time. */
function parseServerTime(value?: string): number | null {
  if (!value) return null;
  const time = Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}+07:00`);
  return Number.isNaN(time) ? null : time;
}

export function StudentDetailCard({
  student,
  classCode,
  canManage,
  scores,
  onClose,
  onSendMessage,
  onUnenroll,
}: StudentDetailCardProps) {
  const t = useTranslations('classes.detail.studentDrawer');
  const format = useFormatter();
  const [isConfirming, setIsConfirming] = useState(false);
  const joinedAt = parseServerTime(student.joinedAt);
  const canRemove = canManage && student.role !== 'OWNER' && Boolean(onUnenroll);

  const scoreRows = [
    { key: 'attendance', value: scores?.data?.attendanceScore },
    { key: 'midterm', value: scores?.data?.midtermScore },
    { key: 'final', value: scores?.data?.finalScore },
  ] as const;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs !m-0" onClick={onClose} aria-hidden="true" />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 !m-0">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-drawer-title"
          className="pointer-events-auto flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-2 border-slate-300 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#1E1F20]"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-6 py-3.5 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-3.5">
              {student.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="h-14 w-14 shrink-0 rounded-full object-cover" src={student.avatarUrl} alt="" />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700 dark:bg-[#162B4D] dark:text-[#A8C7FA]">
                  {student.avatar}
                </div>
              )}
              <div className="min-w-0">
                <h2 id="student-drawer-title" className="truncate text-lg font-bold text-gray-900 dark:text-[#E3E3E3]">
                  {student.name}
                </h2>
                <p className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-[#C4C7C5]">
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-semibold text-blue-700 dark:bg-[#162B4D] dark:text-[#A8C7FA]">
                    {student.status === 'PENDING' ? t('pending') : t(`roles.${student.role}`)}
                  </span>
                  {student.studentCode && <span className="font-mono">{t('studentCode', { code: student.studentCode })}</span>}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E1E5EA] text-gray-600 dark:bg-[#282A2C] dark:text-[#C4C7C5]"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
            <section className={CARD}>
              <h3 className={`${LABEL} mb-3 font-bold`}>{t('contactHeading')}</h3>
              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <dt className={LABEL}>{t('email')}</dt>
                  <dd className="truncate font-medium">
                    {student.email ? (
                      <a className="text-blue-600 hover:underline dark:text-[#A8C7FA]" href={`mailto:${student.email}`}>
                        {student.email}
                      </a>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className={LABEL}>{t('joinedAt')}</dt>
                  <dd className="font-medium text-gray-900 dark:text-[#E3E3E3]">
                    {joinedAt === null ? '—' : format.dateTime(joinedAt, { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </dd>
                </div>
              </dl>
            </section>

            {scores && (
              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-gray-900 dark:text-[#E3E3E3]">{t('scoresHeading')}</h3>
                {scores.isError ? (
                  <p role="alert" className="text-xs text-red-700 dark:text-[#F28B82]">
                    {t('scoresError')}{' '}
                    <button type="button" className="font-semibold underline" onClick={scores.retry}>
                      {t('retry')}
                    </button>
                  </p>
                ) : scores.data === undefined ? (
                  <p role="status" className="text-xs text-gray-500 dark:text-[#8E918F]">
                    {t('loading')}
                  </p>
                ) : scores.data === null ? (
                  <p role="status" className="text-xs text-gray-500 dark:text-[#8E918F]">
                    {t('noScores')}
                  </p>
                ) : (
                  <dl className="grid grid-cols-3 gap-3">
                    {scoreRows.map((row) => (
                      <div key={row.key} className={CARD}>
                        <dt className="text-xs text-gray-500 dark:text-[#8E918F]">{t(`scores.${row.key}`)}</dt>
                        <dd className="mt-1 text-xl font-bold text-gray-900 dark:text-[#E3E3E3]">
                          {row.value == null ? '—' : format.number(row.value, { maximumFractionDigits: 2 })}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 border-t border-slate-100 p-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onSendMessage?.(student)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D3E3FD] px-4 py-3 text-xs font-semibold text-[#041E49] dark:bg-[#A8C7FA] dark:text-[#062E6F]"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              {t('sendMessage', { name: student.name })}
            </button>

            {canRemove &&
              (isConfirming ? (
                <div className={`${CARD} flex flex-col gap-2 text-xs text-gray-700 dark:text-[#C4C7C5]`}>
                  <p>{t('confirmRemove', { name: student.name, code: classCode ?? '' })}</p>
                  <div className="flex justify-end gap-2">
                    <button type="button" className="rounded-full px-4 py-2 font-semibold" onClick={() => setIsConfirming(false)}>
                      {t('cancel')}
                    </button>
                    <button
                      type="button"
                      className="rounded-full bg-red-100 px-4 py-2 font-semibold text-red-900 dark:bg-[#F2B8B5] dark:text-[#601410]"
                      onClick={() => {
                        // The page performs the removal and reports whether it worked.
                        onUnenroll?.(student);
                        onClose();
                      }}
                    >
                      {t('confirmRemoveButton')}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirming(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-red-100 px-4 py-3 text-xs font-semibold text-red-900 dark:bg-[#F2B8B5] dark:text-[#601410]"
                >
                  <span className="material-symbols-outlined text-[18px]">person_remove</span>
                  {student.status === 'PENDING' ? t('rejectRequest') : t('removeFromClass')}
                </button>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
