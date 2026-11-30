/** Pure view helpers for the class mastery matrix: filtering, grouping, navigation, URL state. */
import type { ClassHeatmap, ConceptHeader, KnowledgeGap, MasteryStatus } from '../schemas/mastery.schema';
import { MASTERY_LEVELS } from './mastery-level';

/** Above this many concept columns, columns are grouped by concept category (PRD §9 #13). */
export const GROUPING_THRESHOLD = 30;

export type LevelFilter = MasteryStatus | 'ALL';
export const MAP_VIEWS = ['table', 'graph', 'gaps'] as const;
export type MapView = (typeof MAP_VIEWS)[number];

export interface MapParams {
  courseId: string;
  view: MapView;
  level: LevelFilter;
  search: string;
  /** Student shown in the graph; empty means the class average. */
  student: string;
  /** Zero-based, as the API expects; the URL shows it one-based. */
  page: number;
}

export function readMapParams(params: { get: (name: string) => string | null }): MapParams {
  const level = params.get('level');
  const page = Number(params.get('page'));
  return {
    courseId: params.get('courseId') ?? '',
    view: MAP_VIEWS.find((item) => item === params.get('view')) ?? 'table',
    level: MASTERY_LEVELS.find((item) => item === level) ?? 'ALL',
    search: params.get('q') ?? '',
    student: params.get('student') ?? '',
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
  };
}

/** Writes a partial change onto the current query string, keeping unrelated parameters. */
export function writeMapParams(current: string, patch: Partial<MapParams>): string {
  const next = new URLSearchParams(current);
  const set = (name: string, value: string, isDefault: boolean) =>
    isDefault ? next.delete(name) : next.set(name, value);

  if (patch.courseId !== undefined) set('courseId', patch.courseId, !patch.courseId);
  if (patch.view !== undefined) set('view', patch.view, patch.view === 'table');
  if (patch.level !== undefined) set('level', patch.level, patch.level === 'ALL');
  if (patch.search !== undefined) set('q', patch.search, !patch.search);
  if (patch.student !== undefined) set('student', patch.student, !patch.student);
  if (patch.page !== undefined) set('page', String(patch.page + 1), patch.page <= 0);
  return next.toString();
}

/** Level filtering selects concept columns by the class average; students are never filtered. */
export function filterConceptsByLevel(
  concepts: ConceptHeader[],
  classAverages: ClassHeatmap['classAverages'],
  level: LevelFilter
): ConceptHeader[] {
  if (level === 'ALL') return concepts;
  const statuses = new Map(classAverages.map((item) => [item.conceptId, item.masteryStatus]));
  return concepts.filter((item) => (statuses.get(item.conceptId) ?? 'NOT_STARTED') === level);
}

export interface ConceptColumns {
  concepts: ConceptHeader[];
  /** Empty when the columns are not grouped. */
  groups: Array<{ category: string; span: number }>;
}

export function arrangeConceptColumns(concepts: ConceptHeader[]): ConceptColumns {
  const categories = new Set(concepts.map((item) => item.category ?? ''));
  if (concepts.length <= GROUPING_THRESHOLD || categories.size < 2) {
    return { concepts, groups: [] };
  }
  const groups = [...categories].map((category) => ({
    category,
    items: concepts.filter((item) => (item.category ?? '') === category),
  }));
  return {
    concepts: groups.flatMap((group) => group.items),
    groups: groups.map((group) => ({ category: group.category, span: group.items.length })),
  };
}

export interface CellPosition {
  row: number;
  col: number;
}

/** Arrow-key movement inside the matrix; returns `null` for keys the grid does not handle. */
export function moveCell(
  key: string,
  from: CellPosition,
  rows: number,
  cols: number
): CellPosition | null {
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max - 1);
  switch (key) {
    case 'ArrowUp':
      return { row: clamp(from.row - 1, rows), col: from.col };
    case 'ArrowDown':
      return { row: clamp(from.row + 1, rows), col: from.col };
    case 'ArrowLeft':
      return { row: from.row, col: clamp(from.col - 1, cols) };
    case 'ArrowRight':
      return { row: from.row, col: clamp(from.col + 1, cols) };
    case 'Home':
      return { row: from.row, col: 0 };
    case 'End':
      return { row: from.row, col: cols - 1 };
    default:
      return null;
  }
}

/** Share of assessed students under the threshold, as sent by the server or from its counts. */
export function gapPercentBelow(gap: KnowledgeGap): number {
  if (gap.percentBelow != null) return gap.percentBelow;
  return gap.assessedStudents > 0 ? (gap.studentsBelow / gap.assessedStudents) * 100 : 0;
}

/** `YYYY-MM-DD` as a local calendar day (`new Date(string)` would read it as UTC midnight). */
export function parseCalendarDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

/** SVG polyline points for a 0-100 mastery series, evenly spaced across the width. */
export function sparklinePoints(values: number[], width: number, height: number): string {
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values
    .map((value, index) => {
      const x = values.length > 1 ? index * step : width / 2;
      const y = height - (Math.min(Math.max(value, 0), 100) / 100) * height;
      return `${Number(x.toFixed(1))},${Number(y.toFixed(1))}`;
    })
    .join(' ');
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(-2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}
