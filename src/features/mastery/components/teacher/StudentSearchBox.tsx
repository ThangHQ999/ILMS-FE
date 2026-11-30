'use client';

import { useEffect, useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useDebounce } from '@/hooks/useDebounce';

interface StudentSearchBoxProps {
  /** Value from the URL; remount (via `key`) to reset the input from outside. */
  value: string;
  onCommit: (value: string) => void;
}

export function StudentSearchBox({ value, onCommit }: StudentSearchBoxProps) {
  const t = useTranslations('mastery.teacher');
  const id = useId();
  const [draft, setDraft] = useState(value);
  const debounced = useDebounce(draft, 500);

  // Runs only when typing settles; reacting to `value` would write a stale draft back to the URL.
  useEffect(() => {
    if (debounced === draft && debounced !== value) onCommit(debounced);
  }, [debounced]);

  return (
    <div className="flex min-w-48 flex-1 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {t('searchStudent')}
      </label>
      <input
        id={id}
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={t('searchPlaceholder')}
        className="h-10 w-full rounded-full bg-surface px-4 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring dark:shadow-none"
      />
    </div>
  );
}
