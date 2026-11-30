'use client';

import { useTranslations } from 'next-intl';
import { SMALL_SAMPLE_EVIDENCE } from '../../constants';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { ConceptCell } from '../../schemas/mastery.schema';
import { MASTERY_LEVEL_META, NOT_STARTED_PATTERN } from '../../utils/mastery-level';

interface MatrixCellProps {
  studentName: string;
  conceptName: string;
  value: ConceptCell | undefined;
  position: string;
  isTabStop: boolean;
  onSelect: () => void;
  onFocus: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
  onShowDetails: (element: HTMLElement) => void;
  onHideDetails: () => void;
}

export function MatrixCell({
  studentName,
  conceptName,
  value,
  position,
  isTabStop,
  onSelect,
  onFocus,
  onKeyDown,
  onShowDetails,
  onHideDetails,
}: MatrixCellProps) {
  const t = useTranslations('mastery');
  const format = useMasteryFormat();
  const percent = value?.masteryPercent;
  const status = value?.masteryStatus ?? 'NOT_STARTED';
  const isForgetting = value?.isForgetting === true;
  const isSmallSample =
    value != null && value.evidenceCount > 0 && value.evidenceCount < SMALL_SAMPLE_EVIDENCE;
  const label = t(isForgetting ? 'teacher.cellLabelForgetting' : 'teacher.cellLabel', {
    student: studentName,
    concept: conceptName,
    value: percent == null ? t('teacher.noValue') : format.percent(percent),
    level: t(`levels.${status}`),
  });

  return (
    <button
      type="button"
      data-cell={position}
      tabIndex={isTabStop ? 0 : -1}
      aria-label={isSmallSample ? `${label}, ${t('teacher.smallSample')}` : label}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        onFocus();
        onShowDetails(event.currentTarget);
      }}
      onBlur={onHideDetails}
      onMouseEnter={(event) => onShowDetails(event.currentTarget)}
      onMouseLeave={onHideDetails}
      className={`flex w-full min-w-24 scroll-mb-24 scroll-ml-44 scroll-mt-24 flex-col items-center gap-0.5 whitespace-nowrap rounded-2xl px-2 py-1.5 transition-opacity duration-150 hover:opacity-80 focus-visible:ring-4 focus-visible:ring-ring motion-reduce:transition-none ${MASTERY_LEVEL_META[status].className} ${isForgetting ? 'outline-dashed outline-2 outline-offset-1 outline-amber-500' : ''}`}
      style={status === 'NOT_STARTED' ? { backgroundImage: NOT_STARTED_PATTERN } : undefined}
    >
      <span className="flex items-center gap-1 text-sm font-semibold tabular-nums">
        <span aria-hidden="true" className="material-symbols-outlined !text-[14px]">
          {MASTERY_LEVEL_META[status].icon}
        </span>
        {percent == null ? '—' : format.percent(percent)}
      </span>
      {isSmallSample && <span className="text-[10px] font-normal">{t('teacher.smallSample')}</span>}
    </button>
  );
}
