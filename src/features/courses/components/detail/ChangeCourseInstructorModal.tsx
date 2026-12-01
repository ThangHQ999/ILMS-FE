'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import type { CourseInstructorOption } from '../../schemas/course.schema';
import { searchCourseInstructors } from '../../services/course.service';

export interface ChangeCourseInstructorModalProps {
  isOpen: boolean;
  courseName: string;
  currentInstructorName?: string;
  isPending?: boolean;
  onClose: () => void;
  onConfirm: (instructorId: string) => void;
}

export function ChangeCourseInstructorModal({
  isOpen,
  courseName,
  currentInstructorName,
  isPending = false,
  onClose,
  onConfirm,
}: ChangeCourseInstructorModalProps) {
  const t = useTranslations('courses.detail.instructorModal');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CourseInstructorOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selected, setSelected] = useState<CourseInstructorOption | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setSelected(null);
      setIsSearching(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPending, onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || !trimmed) {
      setResults([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(() => {
      void searchCourseInstructors(trimmed)
        .then((res) => {
          if (!cancelled) setResults(res);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-course-instructor-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full p-6 space-y-4 my-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3
              id="change-course-instructor-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {t('title')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('subtitle', { name: courseName })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label={t('cancelBtn')}
            className="w-8 h-8 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center border-none bg-transparent cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t('currentInstructorLabel')}
          </p>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {currentInstructorName || '—'}
          </p>
        </div>

        <div className="space-y-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none border border-slate-200 dark:border-slate-700"
          />

          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {isSearching ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                {t('searching')}
              </p>
            ) : query.trim() && results.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                {t('noSearchResults')}
              </p>
            ) : (
              results.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected(item)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {item.fullName}
                    </p>
                    {item.email && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.email}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-none bg-transparent cursor-pointer"
          >
            {t('cancelBtn')}
          </button>
          <button
            type="button"
            disabled={!selected || isPending}
            onClick={() => {
              if (selected) onConfirm(selected.id);
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white border-none cursor-pointer disabled:opacity-50"
          >
            {isPending ? t('savingBtn') : t('confirmBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
