'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { ClassHeatmap, HeatmapStudent } from '../../schemas/mastery.schema';
import { arrangeConceptColumns, moveCell, type ConceptColumns } from '../../utils/mastery-matrix';
import { MasteryMatrixHead } from './MasteryMatrixHead';
import { MasteryAverageRow } from './MasteryAverageRow';
import { MatrixCell } from './MatrixCell';
import { MatrixTooltip, type TooltipTarget } from './MatrixTooltip';

interface MasteryMatrixTableProps {
  data: ClassHeatmap;
  /** Concept columns left after the level filter. */
  concepts: ClassHeatmap['concepts'];
  onSelect: (student: HeatmapStudent, conceptId: string | null) => void;
}

export function MasteryMatrixTable({ data, concepts, onSelect }: MasteryMatrixTableProps) {
  const t = useTranslations('mastery.teacher');
  const tableRef = useRef<HTMLTableElement>(null);
  const [active, setActive] = useState({ row: 0, col: 0 });
  const [tooltip, setTooltip] = useState<TooltipTarget | null>(null);
  const columns: ConceptColumns = arrangeConceptColumns(concepts);
  const students = data.students.items;
  // Paging or filtering can shrink the grid; keep exactly one cell reachable with Tab.
  const tabRow = Math.min(active.row, students.length - 1);
  const tabCol = Math.min(active.col, columns.concepts.length - 1);

  function handleKeyDown(event: React.KeyboardEvent, row: number, col: number): void {
    if (event.key === 'Escape') setTooltip(null);
    const next = moveCell(event.key, { row, col }, students.length, columns.concepts.length);
    if (!next) return;
    event.preventDefault();
    tableRef.current?.querySelector<HTMLElement>(`[data-cell="${next.row}-${next.col}"]`)?.focus();
  }

  return (
    // No padding here: sticky cells would stop short of the edges and rows would show through.
    <div
      className="max-h-[70vh] overflow-auto rounded-3xl bg-surface shadow-sm dark:shadow-none"
      onScroll={() => setTooltip(null)}
    >
      <table ref={tableRef} className="w-full border-separate border-spacing-0 text-left text-sm">
        <caption className="sr-only">{t('tableCaption')}</caption>
        <MasteryMatrixHead columns={columns} students={students} />
        <tbody>
          {students.map((student, row) => {
            const values = new Map(student.conceptMastery.map((item) => [item.conceptId, item]));
            return (
              <tr key={student.studentId} className="group">
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-surface py-1 pl-3 pr-2 font-medium group-hover:bg-surface-hover"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(student, null)}
                    className="max-w-40 truncate rounded-full px-2 text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {student.studentName}
                  </button>
                </th>
                {columns.concepts.map((concept, col) => {
                  const value = values.get(concept.conceptId);
                  return (
                    <td key={concept.conceptId} className="p-1 group-hover:bg-surface-hover">
                      <MatrixCell
                        studentName={student.studentName}
                        conceptName={concept.conceptName}
                        value={value}
                        position={`${row}-${col}`}
                        isTabStop={row === tabRow && col === tabCol}
                        onSelect={() => onSelect(student, concept.conceptId)}
                        onFocus={() => setActive({ row, col })}
                        onKeyDown={(event) => handleKeyDown(event, row, col)}
                        onShowDetails={(element) => {
                          const box = element.getBoundingClientRect();
                          setTooltip({
                            studentName: student.studentName,
                            conceptName: concept.conceptName,
                            value,
                            top: box.top,
                            left: box.left + box.width / 2,
                          });
                        }}
                        onHideDetails={() => setTooltip(null)}
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        <MasteryAverageRow concepts={columns.concepts} classAverages={data.classAverages} />
      </table>
      {tooltip && <MatrixTooltip target={tooltip} />}
    </div>
  );
}
