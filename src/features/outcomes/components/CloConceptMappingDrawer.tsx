'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCourseConceptCatalog } from '@/hooks/useCourseConcepts';
import {
  filterCourseConcepts,
  type CourseConceptOption,
} from '@/lib/course-concepts';
import { useCloConcepts, useUpdateCloConcepts } from '../hooks/useOutcomes';
import type { Clo, CloConcept } from '../schemas/clo.schema';

interface CloConceptMappingDrawerProps {
  courseId: string;
  clo: Clo | null;
  isOpen: boolean;
  onClose: () => void;
}

const WEIGHT_PRESETS = [0.25, 0.5, 0.75, 1.0] as const;

export function CloConceptMappingDrawer({
  courseId,
  clo,
  isOpen,
  onClose,
}: CloConceptMappingDrawerProps) {
  const tClo = useTranslations('clo');
  const tDrawer = useTranslations('clo.conceptDrawer');
  const listboxId = useId();
  const titleId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const hasLocalEditsRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [concepts, setConcepts] = useState<CloConcept[]>([]);
  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const isDrawerVisible = isOpen && Boolean(clo);
  const { data: remoteConcepts, isLoading } = useCloConcepts(
    courseId,
    isDrawerVisible ? (clo?.id ?? '') : '',
  );
  const catalogQuery = useCourseConceptCatalog(isDrawerVisible ? courseId : undefined);
  const updateMutation = useUpdateCloConcepts(courseId, clo?.id ?? '');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    hasLocalEditsRef.current = false;
    setConcepts([]);
    setQuery('');
    setIsDropdownOpen(false);
    setHighlightedIndex(0);
  }, [clo?.id, isOpen]);

  useEffect(() => {
    if (!hasLocalEditsRef.current) {
      setConcepts(remoteConcepts ?? []);
    }
  }, [remoteConcepts, clo?.id]);

  useEffect(() => {
    if (!isDrawerVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isDropdownOpen) {
          setIsDropdownOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [isDrawerVisible, isDropdownOpen, onClose]);

  const catalog = catalogQuery.data ?? [];
  const assignedCodes = useMemo(
    () => new Set(concepts.map((c) => c.conceptId.toLowerCase())),
    [concepts],
  );

  const remainingConcepts = useMemo(
    () => filterCourseConcepts(catalog, '', assignedCodes),
    [catalog, assignedCodes],
  );

  const suggestions = useMemo(
    () => filterCourseConcepts(catalog, query, assignedCodes),
    [catalog, query, assignedCodes],
  );

  const activeIndex =
    suggestions.length > 0 ? Math.min(highlightedIndex, suggestions.length - 1) : -1;

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, suggestions.length]);

  useEffect(() => {
    if (!isDropdownOpen || activeIndex < 0) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isDropdownOpen]);

  if (!mounted || typeof document === 'undefined' || !isDrawerVisible || !clo) {
    return null;
  }

  const handleWeightChange = (index: number, val: number) => {
    hasLocalEditsRef.current = true;
    setConcepts((prev) =>
      prev.map((c, i) => (i === index ? { ...c, weight: val } : c)),
    );
  };

  const handleRemoveConcept = (index: number) => {
    hasLocalEditsRef.current = true;
    setConcepts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSelectConcept = (option: CourseConceptOption) => {
    if (assignedCodes.has(option.canonicalCode.toLowerCase())) return;

    const nextAssigned = new Set(assignedCodes);
    nextAssigned.add(option.canonicalCode.toLowerCase());
    const remainingCount = filterCourseConcepts(catalog, '', nextAssigned).length;

    hasLocalEditsRef.current = true;
    setConcepts((prev) => [
      ...prev,
      { conceptId: option.canonicalCode, conceptName: option.label, weight: 1.0 },
    ]);
    setQuery('');
    setHighlightedIndex(0);
    setIsDropdownOpen(remainingCount > 0);
    inputRef.current?.focus();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(0);
        return;
      }
      if (suggestions.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(Math.max(0, suggestions.length - 1));
        return;
      }
      if (suggestions.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      }
      return;
    }

    if ((e.key === 'Tab' || e.key === 'Enter') && isDropdownOpen && suggestions.length > 0) {
      e.preventDefault();
      const target = suggestions[Math.max(0, activeIndex)];
      if (target) handleSelectConcept(target);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      return;
    }

    if (e.key === 'Escape' && isDropdownOpen) {
      e.preventDefault();
      e.stopPropagation();
      setIsDropdownOpen(false);
    }
  };

  const handleSave = () => {
    updateMutation.mutate(
      { concepts },
      {
        onSuccess: () => {
          onClose();
        },
      },
    );
  };

  const activeOptionId =
    isDropdownOpen && activeIndex >= 0
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[80] flex justify-end sm:p-3"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-[3px] animate-in fade-in duration-200"
      />

      <div className="relative z-10 w-full sm:max-w-[460px] h-full bg-white dark:bg-[#1E1F20] sm:rounded-3xl shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 bg-white dark:bg-[#1E1F20] border-b border-slate-100 dark:border-white/5 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA]">
                {clo.code}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F0F4F9] text-[#444746] dark:bg-[#282A2C] dark:text-[#C4C7C5]">
                {tDrawer('levelLabel', { level: tClo(`bloom.${clo.bloomLevel}`) })}
              </span>
            </div>
            <h3 id={titleId} className="text-base font-bold text-[#1F1F1F] dark:text-[#E3E3E3] leading-snug">
              {tDrawer('title', { code: clo.code })}
            </h3>
            {clo.description.trim() && (
              <p className="text-xs leading-relaxed text-[#444746] dark:text-[#C4C7C5] line-clamp-2">
                {clo.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tDrawer('closeAria')}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] dark:text-[#C4C7C5] hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C] transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="px-6 py-5 overflow-y-auto flex-1 space-y-6">
          {/* Keyboard-driven autocomplete picker */}
          <div className="rounded-2xl bg-[#F0F4F9] dark:bg-[#131314] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#1F1F1F] dark:text-[#E3E3E3] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#D3E3FD] dark:bg-[#162B4D] text-[#0B57D0] dark:text-[#A8C7FA] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    hub
                  </span>
                </span>
                <span>{tDrawer('pickerHeading')}</span>
              </h4>
              {catalog.length > 0 && remainingConcepts.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white dark:bg-[#282A2C] text-[10px] font-semibold text-[#444746] dark:text-[#C4C7C5]">
                  {tDrawer('remainingCount', { count: remainingConcepts.length })}
                </span>
              )}
            </div>

            {catalogQuery.isPending ? (
              <div
                className="h-11 w-full animate-pulse rounded-full bg-white/80 dark:bg-[#282A2C]"
                aria-label={tDrawer('loadingCatalog')}
              />
            ) : catalogQuery.isError ? (
              <div
                role="alert"
                className="rounded-2xl bg-[#F9DEDC]/70 dark:bg-[#3C1919] px-3.5 py-2.5 text-xs text-[#410E0B] dark:text-[#F28B82] flex items-center justify-between gap-2"
              >
                <span>{tDrawer('catalogError')}</span>
                <button
                  type="button"
                  onClick={() => void catalogQuery.refetch()}
                  className="font-bold underline cursor-pointer shrink-0"
                >
                  {tDrawer('retry')}
                </button>
              </div>
            ) : catalog.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#1E1F20] p-3.5 text-xs text-[#444746] dark:text-[#C4C7C5] space-y-2.5">
                <p className="leading-relaxed">{tDrawer('catalogEmpty')}</p>
                <Link
                  href={`/courses/${courseId}?tab=knowledgeGraph`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D3E3FD] dark:bg-[#162B4D] font-semibold text-[#041E49] dark:text-[#A8C7FA] hover:brightness-95 transition-all"
                >
                  <span>{tDrawer('openGraphLink')}</span>
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">arrow_forward</span>
                </Link>
              </div>
            ) : remainingConcepts.length === 0 ? (
              <div className="rounded-2xl bg-[#C4EED0]/60 dark:bg-[#142E20] px-3.5 py-2.5 text-xs font-medium text-[#0D652D] dark:text-[#81C995] flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
                <span>{tDrawer('allAssigned')}</span>
              </div>
            ) : (
              <div
                ref={wrapperRef}
                onBlur={(e) => {
                  if (!wrapperRef.current?.contains(e.relatedTarget)) {
                    setIsDropdownOpen(false);
                  }
                }}
              >
                <div className="relative">
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-[18px] text-[#747775] dark:text-[#8E918F] absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      ref={inputRef}
                      type="text"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={isDropdownOpen}
                      aria-controls={listboxId}
                      aria-activedescendant={activeOptionId}
                      autoComplete="off"
                      value={query}
                      placeholder={tDrawer('searchPlaceholder')}
                      onFocus={() => setIsDropdownOpen(true)}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        if (!isDropdownOpen) setIsDropdownOpen(true);
                      }}
                      onKeyDown={handleInputKeyDown}
                      className="w-full h-11 pl-10 pr-9 rounded-full text-xs bg-white dark:bg-[#1E1F20] text-[#1F1F1F] dark:text-[#E3E3E3] placeholder:text-[#747775] dark:placeholder:text-[#8E918F] shadow-2xs ring-1 ring-slate-200/80 dark:ring-white/10 focus:outline-none focus:ring-2 focus:ring-[#0B57D0] dark:focus:ring-[#A8C7FA] transition-shadow"
                    />
                    {query && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setQuery('');
                          inputRef.current?.focus();
                        }}
                        aria-label={tDrawer('clearSearchAria')}
                        className="absolute right-2.5 w-6 h-6 rounded-full flex items-center justify-center text-[#747775] hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
                      </button>
                    )}
                  </div>

                  {isDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-2xl bg-white dark:bg-[#1E1F20] shadow-xl ring-1 ring-slate-200/80 dark:ring-white/10 overflow-hidden">
                      {suggestions.length === 0 ? (
                        <p className="px-4 py-3 text-xs text-[#747775] dark:text-[#8E918F]">
                          {tDrawer('noMatch', { query: query.trim() })}
                        </p>
                      ) : (
                        <ul
                          ref={listRef}
                          id={listboxId}
                          role="listbox"
                          className="max-h-56 overflow-y-auto py-1.5 divide-y divide-slate-100 dark:divide-white/5"
                        >
                          {suggestions.map((opt, idx) => {
                            const isActive = idx === activeIndex;
                            return (
                              <li
                                key={opt.canonicalCode}
                                id={`${listboxId}-opt-${idx}`}
                                role="option"
                                aria-selected={isActive}
                                data-index={idx}
                              >
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onMouseEnter={() => setHighlightedIndex(idx)}
                                  onClick={() => handleSelectConcept(opt)}
                                  className={`relative w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                                    isActive
                                      ? 'bg-[#D3E3FD]/70 dark:bg-[#162B4D] text-[#041E49] dark:text-[#E3E3E3]'
                                      : 'text-[#1F1F1F] dark:text-[#E3E3E3] hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C]'
                                  }`}
                                >
                                  {isActive && (
                                    <span
                                      aria-hidden="true"
                                      className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#0B57D0] dark:bg-[#A8C7FA]"
                                    />
                                  )}
                                  <span className="min-w-0 flex-1 truncate font-medium">
                                    {opt.label}
                                  </span>
                                  <span className="flex items-center gap-1.5 shrink-0">
                                    <span className="px-2 py-0.5 rounded-full bg-[#F0F4F9] dark:bg-[#282A2C] text-[#444746] dark:text-[#C4C7C5] font-mono text-[10px]">
                                      {opt.canonicalCode}
                                    </span>
                                    {isActive && (
                                      <kbd className="px-1.5 py-0.5 rounded-md bg-[#0B57D0] text-white dark:bg-[#A8C7FA] dark:text-[#062E6F] font-semibold text-[10px]">
                                        Tab
                                      </kbd>
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* Keyboard shortcut chips */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#747775] dark:text-[#8E918F]">
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-[#282A2C] font-mono text-[10px] text-[#1F1F1F] dark:text-[#E3E3E3] shadow-2xs">↑↓</kbd>
                    <span>{tDrawer('kbdNavigate')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-[#282A2C] font-mono text-[10px] text-[#1F1F1F] dark:text-[#E3E3E3] shadow-2xs">Tab</kbd>
                    <span>/</span>
                    <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-[#282A2C] font-mono text-[10px] text-[#1F1F1F] dark:text-[#E3E3E3] shadow-2xs">Enter</kbd>
                    <span>{tDrawer('kbdAdd')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-[#282A2C] font-mono text-[10px] text-[#1F1F1F] dark:text-[#E3E3E3] shadow-2xs">Esc</kbd>
                    <span>{tDrawer('kbdClose')}</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* List of mapped concepts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
                {tDrawer('assignedHeading', { count: concepts.length })}
              </h4>
            </div>

            {isLoading ? (
              <div className="space-y-2.5" aria-label={tDrawer('loadingAssigned')}>
                {[0, 1].map((idx) => (
                  <div key={idx} className="h-20 rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] animate-pulse" />
                ))}
              </div>
            ) : concepts.length === 0 ? (
              <div className="rounded-2xl bg-[#F0F4F9]/70 dark:bg-[#282A2C]/40 px-6 py-8 text-center space-y-2.5">
                <div className="w-11 h-11 mx-auto rounded-full bg-[#D3E3FD]/80 dark:bg-[#162B4D] text-[#0B57D0] dark:text-[#A8C7FA] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">hub</span>
                </div>
                <p className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                  {tDrawer('emptyAssigned')}
                </p>
                <p className="text-[11px] leading-relaxed text-[#747775] dark:text-[#8E918F] max-w-xs mx-auto">
                  {tDrawer('emptyAssignedHint')}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {concepts.map((concept, idx) => (
                  <div
                    key={`${concept.conceptId}-${idx}`}
                    className="p-3.5 rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] space-y-2.5 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-bold text-[#1F1F1F] dark:text-[#E3E3E3] truncate">
                          {concept.conceptName}
                        </p>
                        <span
                          title={concept.conceptId}
                          className="inline-block max-w-full truncate px-2 py-0.5 rounded-full bg-white dark:bg-[#1E1F20] text-[#444746] dark:text-[#C4C7C5] font-mono text-[10px]"
                        >
                          {concept.conceptId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveConcept(idx)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#747775] hover:text-[#B3261E] hover:bg-[#F9DEDC] dark:hover:bg-[#3C1919] dark:hover:text-[#F28B82] transition-colors cursor-pointer shrink-0"
                        aria-label={tDrawer('removeAria', { name: concept.conceptName })}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#444746] dark:text-[#C4C7C5] font-medium">
                          {tDrawer('weightLabel')}
                        </span>
                        <div className="flex items-center gap-1">
                          {WEIGHT_PRESETS.map((preset) => {
                            const isSelected = Math.abs(concept.weight - preset) < 0.01;
                            return (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => handleWeightChange(idx, preset)}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA]'
                                    : 'bg-white/70 dark:bg-[#1E1F20] text-[#747775] dark:text-[#8E918F] hover:text-[#1F1F1F] dark:hover:text-[#E3E3E3]'
                                }`}
                              >
                                {Math.round(preset * 100)}%
                              </button>
                            );
                          })}
                          <span className="ml-1 font-bold font-mono text-[#0B57D0] dark:text-[#A8C7FA] min-w-[2.5rem] text-right">
                            {(concept.weight * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.05"
                        value={concept.weight}
                        onChange={(e) => handleWeightChange(idx, Number(e.target.value))}
                        className="w-full accent-[#0B57D0] dark:accent-[#A8C7FA] cursor-pointer"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-white/5 flex items-center justify-end gap-2.5 bg-[#F0F4F9]/80 dark:bg-[#131314]/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full text-xs font-semibold text-[#444746] dark:text-[#C4C7C5] hover:bg-slate-200/70 dark:hover:bg-[#282A2C] transition-colors cursor-pointer"
          >
            {tDrawer('closeBtn')}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="px-5 py-2.5 rounded-full text-xs font-bold bg-[#0B57D0] hover:brightness-110 text-white dark:bg-[#A8C7FA] dark:text-[#062E6F] transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            {updateMutation.isPending ? tDrawer('savingBtn') : tDrawer('saveBtn')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
