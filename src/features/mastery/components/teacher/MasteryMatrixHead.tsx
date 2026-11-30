'use client';

import { useTranslations } from 'next-intl';
import type { HeatmapStudent } from '../../schemas/mastery.schema';
import type { ConceptColumns } from '../../utils/mastery-matrix';

interface MasteryMatrixHeadProps {
  columns: ConceptColumns;
  students: HeatmapStudent[];
}

export function MasteryMatrixHead({ columns, students }: MasteryMatrixHeadProps) {
  const t = useTranslations('mastery.teacher');
  const isGrouped = columns.groups.length > 0;
  const removed = new Set(
    students.flatMap((student) =>
      student.conceptMastery.filter((item) => item.inGraph === false).map((item) => item.conceptId)
    )
  );
  const studentHeader = (
    <th
      scope="col"
      rowSpan={isGrouped ? 2 : 1}
      className="sticky left-0 z-10 min-w-44 bg-surface py-3 pl-5 pr-3 align-bottom text-xs font-semibold uppercase text-muted-foreground"
    >
      {t('student')}
    </th>
  );

  return (
    <thead className="sticky top-0 z-20 bg-surface">
      {isGrouped && (
        <tr>
          {studentHeader}
          {columns.groups.map((group) => (
            <th
              key={group.category}
              scope="colgroup"
              colSpan={group.span}
              className="bg-surface px-3 pt-2 text-xs font-semibold text-foreground"
            >
              {/* Stays beside the student column while its group scrolls underneath. */}
              <span className="sticky left-48 inline-block whitespace-nowrap">
                {group.category || t('uncategorized')}
              </span>
            </th>
          ))}
        </tr>
      )}
      <tr>
        {!isGrouped && studentHeader}
        {columns.concepts.map((concept) => (
          <th
            key={concept.conceptId}
            scope="col"
            className="min-w-28 max-w-40 bg-surface p-3 align-bottom text-xs font-semibold text-muted-foreground"
          >
            {concept.conceptName}
            {removed.has(concept.conceptId) && (
              <span className="block text-[10px] font-normal">{t('notInGraph')}</span>
            )}
          </th>
        ))}
      </tr>
    </thead>
  );
}
