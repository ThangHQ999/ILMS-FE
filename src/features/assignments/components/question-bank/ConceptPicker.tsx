'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCourseConceptCatalog } from '../../hooks/useConceptCatalog';
import type { ConceptMapping } from '../../schemas/question-bank.schema';
import {
  MAX_CONCEPTS_PER_QUESTION,
  toggleConceptMapping,
  togglePrimaryConcept,
} from '../../utils/concept-mapping';

interface ConceptPickerProps {
  courseId?: string;
  classId?: string;
  selected: ConceptMapping[];
  onChange: (next: ConceptMapping[]) => void;
}

const SEARCH_THRESHOLD = 12;

const CHIP_BASE =
  'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const CHIP_ACTIVE = 'bg-primary-container text-on-primary-container';
const CHIP_IDLE = 'bg-surface text-foreground hover:bg-surface-hover';

export function ConceptPicker({ courseId, classId, selected, onChange }: ConceptPickerProps) {
  const t = useTranslations('mastery.conceptPicker');
  const catalog = useCourseConceptCatalog(courseId, classId);
  const [keyword, setKeyword] = useState('');

  const hasCourse = Boolean(courseId && courseId !== 'ALL');
  const options = hasCourse ? (catalog.data ?? []) : [];
  const selectedCodes = new Set(selected.map((item) => item.conceptId));
  const optionCodes = new Set(options.map((item) => item.canonicalCode));
  // Tags that the catalog cannot show stay visible so they can still be removed.
  const detached = selected.filter((item) => !optionCodes.has(item.conceptId));
  const isFull = selected.length >= MAX_CONCEPTS_PER_QUESTION;
  const needle = keyword.trim().toLowerCase();
  const visible = needle
    ? options.filter((item) => item.label.toLowerCase().includes(needle))
    : options;

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-xs font-medium text-muted-foreground">{t('label')}</legend>
      <div className="space-y-2 rounded-2xl bg-background p-3">
        {detached.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {detached.map((item) => (
              <button
                key={item.conceptId}
                type="button"
                onClick={() => onChange(selected.filter((c) => c.conceptId !== item.conceptId))}
                aria-label={t('remove', { name: item.name })}
                className={`${CHIP_BASE} ${CHIP_ACTIVE}`}
              >
                {item.name}
                {catalog.isSuccess && hasCourse && <span className="opacity-70">· {t('notInCatalog')}</span>}
                <span aria-hidden="true" className="material-symbols-outlined !text-[14px]">close</span>
              </button>
            ))}
          </div>
        )}

        {!hasCourse ? (
          <p className="text-xs text-muted-foreground">{t('pickCourse')}</p>
        ) : catalog.isPending ? (
          <div role="status" aria-label={t('loading')} className="flex flex-wrap gap-1.5">
            {[0, 1, 2, 3].map((index) => (
              <span key={index} className="h-6 w-24 animate-pulse rounded-full bg-surface" />
            ))}
          </div>
        ) : catalog.isError ? (
          <p role="alert" className="text-xs">
            {t('loadError')}{' '}
            <button type="button" className="font-semibold underline" onClick={() => void catalog.refetch()}>
              {t('retry')}
            </button>
          </p>
        ) : options.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t('empty')}</p>
        ) : (
          <>
            {options.length > SEARCH_THRESHOLD && (
              <input
                type="search"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                // Enter must not submit the surrounding question form.
                onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
                aria-label={t('search')}
                placeholder={t('search')}
                className="w-full rounded-full bg-surface px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            )}
            {visible.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t('noMatch')}</p>
            ) : (
              <div
                className={`flex max-h-28 flex-wrap gap-1.5 overflow-y-auto p-0.5 transition-opacity ${catalog.isFetching ? 'opacity-70' : ''}`}
              >
                {visible.map((option) => {
                  const isActive = selectedCodes.has(option.canonicalCode);
                  return (
                    <button
                      key={option.canonicalCode}
                      type="button"
                      aria-pressed={isActive}
                      disabled={!isActive && isFull}
                      onClick={() => onChange(toggleConceptMapping(selected, option))}
                      className={`${CHIP_BASE} disabled:opacity-40 ${isActive ? CHIP_ACTIVE : CHIP_IDLE}`}
                    >
                      {isActive && (
                        <span aria-hidden="true" className="material-symbols-outlined !text-[14px]">check</span>
                      )}
                      {option.label}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {selected.length > 1 && (
          <ul className="flex flex-wrap gap-1.5">
            {selected.map((item) => {
              const isPrimary = item.isPrimary !== false;
              return (
                <li key={item.conceptId}>
                  <button
                    type="button"
                    aria-pressed={isPrimary}
                    aria-label={t('togglePrimary', { name: item.name })}
                    onClick={() => onChange(togglePrimaryConcept(selected, item.conceptId))}
                    className={`${CHIP_BASE} ${CHIP_IDLE}`}
                  >
                    <span aria-hidden="true" className="material-symbols-outlined !text-[14px]">
                      {isPrimary ? 'star' : 'star_half'}
                    </span>
                    {item.name} · {t(isPrimary ? 'primary' : 'secondary')}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {isFull && <p className="text-xs text-muted-foreground">{t('limit', { max: MAX_CONCEPTS_PER_QUESTION })}</p>}
      </div>
    </fieldset>
  );
}
