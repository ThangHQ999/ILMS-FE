'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import type { ClassCourse, ClassMember } from '../../schemas/class-detail.schema';
import {
  searchScheduleTeachers,
  type ScheduleTeacherOption,
} from '../../services/class.service';

export interface AssignCourseTeacherModalProps {
  isOpen: boolean;
  course: ClassCourse | null;
  classMembers: ClassMember[];
  isPending?: boolean;
  onClose: () => void;
  onAssign: (courseId: string, teacherId: string) => void;
  onClearTeacher?: (courseId: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GV';
  return parts
    .slice(-2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function AssignCourseTeacherModal({
  isOpen,
  course,
  classMembers,
  isPending = false,
  onClose,
  onAssign,
  onClearTeacher,
}: AssignCourseTeacherModalProps) {
  const t = useTranslations('classes.detail.assignTeacherModal');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ScheduleTeacherOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<{
    id: string;
    fullName: string;
    email?: string | null;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSearchResults([]);
      setSelectedTeacher(null);
      setIsSearching(false);
      return;
    }
    if (course?.teacherId && course.instructorName) {
      setSelectedTeacher({
        id: course.teacherId,
        fullName: course.instructorName,
      });
    } else {
      setSelectedTeacher(null);
    }
    setSearchQuery('');
    setSearchResults([]);
  }, [isOpen, course?.id, course?.teacherId, course?.instructorName]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPending, onClose]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!isOpen || !trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(() => {
      void searchScheduleTeachers(trimmed)
        .then((res) => {
          if (!cancelled) {
            setSearchResults(res);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setIsSearching(false);
          }
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, searchQuery]);

  const classTeachers = useMemo(
    () =>
      classMembers.filter(
        (m) => m.status === 'APPROVED' && (m.role === 'OWNER' || m.role === 'TEACHER')
      ),
    [classMembers]
  );

  if (!isOpen || !course) return null;

  const hasCurrentTeacher = Boolean(course.teacherId || course.instructorName);
  const isUnchangedSelection =
    Boolean(selectedTeacher?.id) && selectedTeacher?.id === course.teacherId;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-course-teacher-title"
    >
      <div className="bg-white dark:bg-[#1E1F20] rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xl max-w-lg w-full p-6 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#D3E3FD] dark:bg-[#162B4D] text-[#041E49] dark:text-[#A8C7FA] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">person_add</span>
            </div>
            <div>
              <h3
                id="assign-course-teacher-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                {t('title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('subtitle', { code: course.code, name: course.name })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label={t('cancelBtn')}
            className="w-8 h-8 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center border-none bg-transparent cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Current teacher status */}
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#131314]">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('currentTeacherLabel')}
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
              {course.instructorName || t('unassigned')}
            </p>
          </div>
          {hasCurrentTeacher && onClearTeacher && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => onClearTeacher(course.id)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:opacity-90 border-none cursor-pointer shrink-0 disabled:opacity-50"
            >
              {t('clearTeacherBtn')}
            </button>
          )}
        </div>

        {/* Quick pick from class teachers */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('classTeachersLabel')}
          </p>
          {classTeachers.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              {t('noClassTeachers')}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 max-h-36 overflow-y-auto pr-1">
              {classTeachers.map((member) => {
                const isSelected = selectedTeacher?.id === member.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() =>
                      setSelectedTeacher({
                        id: member.id,
                        fullName: member.name,
                        email: member.email,
                      })
                    }
                    className={`w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-2xl transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-[#D3E3FD]/50 dark:bg-[#162B4D] border-blue-500 dark:border-blue-400'
                        : 'bg-slate-50 dark:bg-[#131314] border-transparent hover:bg-slate-100 dark:hover:bg-[#282A2C]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-[#282A2C] text-blue-800 dark:text-[#A8C7FA] flex items-center justify-center text-xs font-bold shrink-0">
                        {getInitials(member.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {member.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {member.email}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white dark:bg-[#282A2C] text-slate-700 dark:text-slate-300 shrink-0">
                      {member.role === 'OWNER' ? t('roleOwner') : t('roleTeacher')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Search across system users */}
        <div className="space-y-2">
          <label
            htmlFor="assign-teacher-search"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {t('searchLabel')}
          </label>
          <div className="relative flex items-center bg-slate-100 dark:bg-[#131314] px-3.5 py-2.5 rounded-2xl">
            <span className="material-symbols-outlined text-slate-400 text-[18px] mr-2">
              search
            </span>
            <input
              id="assign-teacher-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none border-none"
            />
          </div>

          {searchQuery.trim() && (
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {isSearching ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2 px-1">
                  {t('searching')}
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2 px-1">
                  {t('noSearchResults')}
                </p>
              ) : (
                searchResults.map((user) => {
                  const isSelected = selectedTeacher?.id === user.id;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() =>
                        setSelectedTeacher({
                          id: user.id,
                          fullName: user.fullName,
                          email: user.email,
                        })
                      }
                      className={`w-full text-left flex items-center gap-2.5 p-2.5 rounded-2xl transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-[#D3E3FD]/50 dark:bg-[#162B4D] border-blue-500 dark:border-blue-400'
                          : 'bg-slate-50 dark:bg-[#131314] border-transparent hover:bg-slate-100 dark:hover:bg-[#282A2C]'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-[#282A2C] text-blue-800 dark:text-[#A8C7FA] flex items-center justify-center text-xs font-bold shrink-0">
                        {getInitials(user.fullName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {user.fullName}
                        </p>
                        {user.email && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {user.email}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {selectedTeacher && (
          <div className="text-xs text-blue-700 dark:text-[#A8C7FA] bg-blue-50 dark:bg-[#162B4D]/60 px-3.5 py-2 rounded-xl flex items-center justify-between gap-2">
            <span className="truncate">
              {t('selectedLabel')}: <strong>{selectedTeacher.fullName}</strong>
            </span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="px-4 py-2 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-none bg-transparent cursor-pointer"
          >
            {t('cancelBtn')}
          </button>
          <button
            type="button"
            disabled={!selectedTeacher || isPending || isUnchangedSelection}
            onClick={() => {
              if (selectedTeacher) {
                onAssign(course.id, selectedTeacher.id);
              }
            }}
            className="px-5 py-2 rounded-full text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs border-none cursor-pointer disabled:opacity-50"
          >
            {isPending ? t('savingBtn') : t('confirmBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
