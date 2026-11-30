'use client';

import { useTranslations } from 'next-intl';
import { MASTERY_LEVELS, MASTERY_LEVEL_META, NOT_STARTED_PATTERN } from '../../utils/mastery-level';

export function MasteryLegend() {
  const t = useTranslations('mastery');

  return (
    <ul aria-label={t('teacher.legend')} className="flex flex-wrap items-center gap-2 text-xs">
      {MASTERY_LEVELS.map((level) => (
        <li
          key={level}
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 font-medium ${MASTERY_LEVEL_META[level].className}`}
          style={level === 'NOT_STARTED' ? { backgroundImage: NOT_STARTED_PATTERN } : undefined}
        >
          <span aria-hidden="true" className="material-symbols-outlined !text-[14px]">
            {MASTERY_LEVEL_META[level].icon}
          </span>
          {t(`levels.${level}`)}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-muted-foreground">
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 rounded-md outline-dashed outline-2 outline-amber-500"
        />
        {t('teacher.forgettingLegend')}
      </li>
    </ul>
  );
}
