'use client';

import { useTranslations } from 'next-intl';
import type { ClassHeatmap } from '../../schemas/mastery.schema';
import { MasteryBadge } from '../shared/MasteryBadge';

interface MasteryAverageRowProps {
  concepts: ClassHeatmap['concepts'];
  /** Whole-class values from the server; never averaged from the visible page. */
  classAverages: ClassHeatmap['classAverages'];
}

export function MasteryAverageRow({ concepts, classAverages }: MasteryAverageRowProps) {
  const t = useTranslations('mastery.teacher');
  const averages = new Map(classAverages.map((item) => [item.conceptId, item]));

  return (
    <tfoot className="sticky bottom-0 z-20 bg-surface">
      <tr>
        <th scope="row" className="sticky left-0 z-10 bg-surface py-3 pl-5 pr-3 text-xs font-semibold">
          {t('classAverage')}
        </th>
        {concepts.map((concept) => {
          const average = averages.get(concept.conceptId);
          return (
            <td key={concept.conceptId} className="bg-surface px-1 py-2 text-center">
              <MasteryBadge
                percent={average?.averageMastery}
                status={average?.masteryStatus ?? 'NOT_STARTED'}
              />
              {average && (
                <span className="mt-0.5 block whitespace-nowrap text-[10px] text-muted-foreground">
                  {t('coverage', {
                    assessed: average.assessedStudents,
                    total: average.totalStudents,
                  })}
                </span>
              )}
            </td>
          );
        })}
      </tr>
    </tfoot>
  );
}
