/** Which of the UI states the class views are in (10-code.md §7). */
import type { ClassHeatmap } from '../schemas/mastery.schema';
import { filterConceptsByLevel, type LevelFilter } from './mastery-matrix';

/** Development-only overrides offered by the state preview toolbar. */
export const PREVIEW_STATES = [
  'live',
  'loading',
  'empty',
  'filtered',
  'archived',
  'error',
  'fetching',
] as const;
export type PreviewState = (typeof PREVIEW_STATES)[number];

export type MatrixState =
  | 'loading'
  | 'error'
  | 'noConcepts'
  | 'noStudents'
  | 'noSearchMatch'
  | 'noLevelMatch'
  | 'ready';

interface MatrixStateInput {
  preview: PreviewState;
  isError: boolean;
  data: ClassHeatmap | undefined;
  /** `data` still belongs to the previous page or search. */
  isPlaceholder?: boolean;
  search: string;
  level: LevelFilter;
}

export function resolveMatrixState({
  preview,
  isError,
  data,
  isPlaceholder = false,
  search,
  level,
}: MatrixStateInput): MatrixState {
  if (preview === 'loading') return 'loading';
  if (preview === 'error') return 'error';
  if (preview === 'empty') return 'noConcepts';
  if (preview === 'filtered') return 'noSearchMatch';
  // A failed background refresh keeps the data on screen; only a first load can be a full error.
  if (!data) return isError ? 'error' : 'loading';
  if (data.concepts.length === 0) return 'noConcepts';
  if (data.students.totalElements === 0) {
    // An empty previous result says nothing about the query now loading.
    if (isPlaceholder) return 'loading';
    return search ? 'noSearchMatch' : 'noStudents';
  }
  if (filterConceptsByLevel(data.concepts, data.classAverages, level).length === 0) {
    return 'noLevelMatch';
  }
  return 'ready';
}

/** No graded answer anywhere in the class yet, so every cell is blank. */
export function hasNoEvidence(data: ClassHeatmap): boolean {
  return data.classAverages.every((item) => item.assessedStudents === 0);
}
