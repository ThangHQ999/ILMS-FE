'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { MyCourseItem } from '../schemas/course.schema';

export interface MyCourseCardProps {
  course: MyCourseItem;
}

function isValidImageSrc(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  );
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) return 'GV';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MyCourseCard({ course }: MyCourseCardProps) {
  const t = useTranslations('courses.myCourses');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [course.teacher?.avatarUrl]);

  useEffect(() => {
    setBannerFailed(false);
  }, [course.backgroundUrl]);

  const courseHref = `/courses/${course.id}?classId=${course.classId}`;
  const classHref = `/classes/${course.classId}`;

  const roleBadge = (() => {
    const normalized = course.myRoleInClass?.toUpperCase();
    if (normalized === 'OWNER') {
      return {
        label: t('roleOwner'),
        className: 'bg-purple-600/90 text-white border-purple-400/40',
      };
    }
    if (normalized === 'TEACHER') {
      return {
        label: t('roleTeacher'),
        className: 'bg-blue-600/90 text-white border-blue-400/40',
      };
    }
    return {
      label: t('roleStudent'),
      className: 'bg-slate-900/75 text-white border-white/20',
    };
  })();

  const isDraft = course.status?.toUpperCase() === 'DRAFT';

  return (
    <article className="group flex flex-col bg-white dark:bg-[#1E1F20] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs hover:shadow-md hover:border-blue-300/80 dark:hover:border-blue-700/70 transition-all duration-200">
      {/* Top Banner */}
      <Link href={courseHref} className="relative h-32 w-full block overflow-hidden bg-slate-100 dark:bg-slate-800">
        {isValidImageSrc(course.backgroundUrl) && !bannerFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.backgroundUrl.trim()}
            alt={course.name}
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 dark:from-blue-900 dark:via-indigo-900 dark:to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono tracking-wide bg-white/95 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 shadow-xs">
            <span className="material-symbols-outlined text-[14px] text-blue-600 dark:text-blue-400">
              menu_book
            </span>
            {course.courseCode}
          </span>

          <div className="flex items-center gap-1.5">
            {isDraft && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/95 text-white shadow-xs">
                {t('statusDraft')}
              </span>
            )}
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border backdrop-blur-xs shadow-xs ${roleBadge.className}`}
            >
              {roleBadge.label}
            </span>
          </div>
        </div>

        {/* Semester chip bottom-left */}
        {(course.semester || course.academicYear) && (
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-white/90">
            <span className="truncate">
              {[course.semester, course.academicYear].filter(Boolean).join(' • ')}
            </span>
          </div>
        )}
      </Link>

      {/* Card Body */}
      <div className="flex-1 p-5 flex flex-col gap-3.5">
        {/* Class badge link */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href={classHref}
            className="inline-flex items-center gap-1.5 max-w-full px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors text-xs font-medium"
            title={`${course.className} (${course.classCode})`}
          >
            <span className="material-symbols-outlined text-[15px] shrink-0">school</span>
            <span className="truncate">{course.className}</span>
            <span className="text-[11px] font-mono opacity-80 shrink-0">({course.classCode})</span>
          </Link>
        </div>

        {/* Course title & description */}
        <div className="space-y-1.5">
          <Link href={courseHref} className="block">
            <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug">
              {course.name}
            </h3>
          </Link>
          {course.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {course.description}
            </p>
          )}
        </div>

        {/* Instructor */}
        <div className="flex items-center gap-2.5 pt-1">
          {isValidImageSrc(course.teacher?.avatarUrl) && !avatarFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={course.teacher.avatarUrl.trim()}
              alt={course.teacher.fullName || ''}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-[11px] font-bold border border-slate-200 dark:border-slate-700 shrink-0">
              {course.teacher?.fullName ? getInitials(course.teacher.fullName) : (
                <span className="material-symbols-outlined text-[15px]">person</span>
              )}
            </div>
          )}
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
            {course.teacher?.fullName || t('teacherUnassigned')}
          </span>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1 min-w-0">
            <span className="material-symbols-outlined text-[15px] text-slate-400 shrink-0">layers</span>
            <span className="truncate">{t('statsChapters', { count: course.chaptersCount })}</span>
          </div>
          <div className="flex items-center gap-1 min-w-0">
            <span className="material-symbols-outlined text-[15px] text-slate-400 shrink-0">play_lesson</span>
            <span className="truncate">{t('statsLessons', { count: course.lessonsCount })}</span>
          </div>
          <div className="flex items-center gap-1 min-w-0">
            <span className="material-symbols-outlined text-[15px] text-slate-400 shrink-0">description</span>
            <span className="truncate">{t('statsMaterials', { count: course.materialsCount })}</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-auto space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {t('progressLabel')}
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              {course.progressPercent}% ({t('progressValue', {
                completed: course.completedLessonsCount,
                total: course.lessonsCount,
              })})
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, course.progressPercent))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer CTA */}
      <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <Link
          href={classHref}
          className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
        >
          {t('viewClass')}
        </Link>
        <Link
          href={courseHref}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
        >
          <span>{t('openCourse')}</span>
          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
        </Link>
      </div>
    </article>
  );
}
