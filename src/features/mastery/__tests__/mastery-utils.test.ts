import assert from 'node:assert/strict';
import test from 'node:test';
import type { ClassHeatmap, ConceptHeader } from '../schemas/mastery.schema';
import { compareByMastery, getMasteryLevel } from '../utils/mastery-level';
import {
  arrangeConceptColumns,
  filterConceptsByLevel,
  gapPercentBelow,
  moveCell,
  readMapParams,
  sparklinePoints,
  writeMapParams,
} from '../utils/mastery-matrix';
import { resolveMatrixState } from '../utils/matrix-state';

test('mastery level boundaries for the EMA engine (MASTERED from 85)', () => {
  const cases: Array<[number | null | undefined, string]> = [
    [null, 'NOT_STARTED'],
    [undefined, 'NOT_STARTED'],
    [Number.NaN, 'NOT_STARTED'],
    [0, 'WEAK'],
    [39.9, 'WEAK'],
    [40, 'DEVELOPING'],
    [69.9, 'DEVELOPING'],
    [70, 'PROFICIENT'],
    [84.9, 'PROFICIENT'],
    [85, 'MASTERED'],
    [100, 'MASTERED'],
  ];
  for (const [percent, level] of cases) {
    assert.equal(getMasteryLevel(percent, 'ema'), level, `${percent}`);
  }
});

test('the latest-accuracy engine (or no engine field) keeps MASTERED at 90', () => {
  for (const engine of ['latest-accuracy', null, undefined] as const) {
    assert.equal(getMasteryLevel(89.9, engine), 'PROFICIENT');
    assert.equal(getMasteryLevel(90, engine), 'MASTERED');
  }
});

test('sorting puts the weakest first and concepts without evidence last', () => {
  const sorted = [{ masteryPercent: null }, { masteryPercent: 80 }, { masteryPercent: 0 }, {}]
    .sort(compareByMastery)
    .map((item) => item.masteryPercent);
  assert.deepEqual(sorted, [0, 80, null, undefined]);
});

const concept = (id: string, category = 'General'): ConceptHeader => ({
  conceptId: id,
  conceptName: id.toUpperCase(),
  category,
});

const average = (id: string, masteryStatus: 'WEAK' | 'MASTERED') => ({
  ...concept(id),
  averageMastery: masteryStatus === 'WEAK' ? 20 : 95,
  masteryStatus,
  assessedStudents: 1,
  totalStudents: 2,
});

test('level filter selects concept columns by class average', () => {
  const concepts = [concept('a'), concept('b'), concept('c')];
  const averages = [average('a', 'WEAK'), average('b', 'MASTERED')];
  const ids = (level: 'ALL' | 'WEAK' | 'NOT_STARTED') =>
    filterConceptsByLevel(concepts, averages, level).map((item) => item.conceptId);
  assert.deepEqual(ids('ALL'), ['a', 'b', 'c']);
  assert.deepEqual(ids('WEAK'), ['a']);
  assert.deepEqual(ids('NOT_STARTED'), ['c']);
});

test('columns are grouped by category only above 30 concepts', () => {
  const few = [concept('a', 'x'), concept('b', 'y')];
  assert.deepEqual(arrangeConceptColumns(few), { concepts: few, groups: [] });

  const many = Array.from({ length: 31 }, (_, i) => concept(`c${i}`, i % 2 ? 'odd' : 'even'));
  const arranged = arrangeConceptColumns(many);
  assert.deepEqual(arranged.groups, [
    { category: 'even', span: 16 },
    { category: 'odd', span: 15 },
  ]);
  assert.equal(arranged.concepts.length, 31);
  assert.ok(arranged.concepts.slice(0, 16).every((item) => item.category === 'even'));
});

test('arrow keys move inside the grid and stop at its edges', () => {
  assert.deepEqual(moveCell('ArrowRight', { row: 0, col: 0 }, 2, 3), { row: 0, col: 1 });
  assert.deepEqual(moveCell('ArrowUp', { row: 0, col: 0 }, 2, 3), { row: 0, col: 0 });
  assert.deepEqual(moveCell('ArrowDown', { row: 1, col: 2 }, 2, 3), { row: 1, col: 2 });
  assert.deepEqual(moveCell('End', { row: 1, col: 0 }, 2, 3), { row: 1, col: 2 });
  assert.deepEqual(moveCell('Home', { row: 1, col: 2 }, 2, 3), { row: 1, col: 0 });
  assert.equal(moveCell('Enter', { row: 0, col: 0 }, 2, 3), null);
});

test('map filters round-trip through the URL and keep unrelated parameters', () => {
  assert.deepEqual(readMapParams(new URLSearchParams('tab=mastery')), {
    courseId: '',
    view: 'table',
    level: 'ALL',
    search: '',
    student: '',
    page: 0,
  });
  assert.equal(readMapParams(new URLSearchParams('level=BOGUS&page=-2&view=x')).level, 'ALL');
  assert.equal(readMapParams(new URLSearchParams('page=3')).page, 2);

  const query = writeMapParams('tab=mastery', {
    courseId: 'c1',
    view: 'gaps',
    level: 'WEAK',
    search: 'an',
    page: 1,
  });
  assert.equal(query, 'tab=mastery&courseId=c1&view=gaps&level=WEAK&q=an&page=2');
  assert.equal(
    writeMapParams(query, { view: 'table', level: 'ALL', search: '', page: 0 }),
    'tab=mastery&courseId=c1'
  );
});

test('gap share uses the server value, else its counts, without dividing by zero', () => {
  const gap = { ...concept('a'), studentsBelow: 1, assessedStudents: 4, totalStudents: 10 };
  assert.equal(gapPercentBelow({ ...gap, percentBelow: 33.3 }), 33.3);
  assert.equal(gapPercentBelow(gap), 25);
  assert.equal(gapPercentBelow({ ...gap, assessedStudents: 0 }), 0);
});

test('sparkline points stay inside the box', () => {
  assert.equal(sparklinePoints([0, 50, 100], 100, 40), '0,40 50,20 100,0');
  assert.equal(sparklinePoints([120], 100, 40), '50,0');
});

test('matrix state distinguishes loading, error, zero data and empty filters', () => {
  const data: ClassHeatmap = {
    classId: 'k',
    className: 'K',
    courseId: 'c',
    courseTitle: 'C',
    concepts: [concept('a')],
    students: {
      items: [],
      pageNumber: 0,
      pageSize: 50,
      totalElements: 0,
      totalPages: 0,
      isLast: true,
    },
    classAverages: [average('a', 'WEAK')],
  };
  const base = { preview: 'live', isError: false, data, search: '', level: 'ALL' } as const;
  const populated = { ...data, students: { ...data.students, totalElements: 3 } };

  assert.equal(resolveMatrixState({ ...base, data: undefined }), 'loading');
  assert.equal(resolveMatrixState({ ...base, data: undefined, isError: true }), 'error');
  assert.equal(resolveMatrixState({ ...base, data: { ...data, concepts: [] } }), 'noConcepts');
  assert.equal(resolveMatrixState(base), 'noStudents');
  assert.equal(resolveMatrixState({ ...base, search: 'zz' }), 'noSearchMatch');
  // Clearing a search that found nobody must not claim the class has no students.
  assert.equal(resolveMatrixState({ ...base, isPlaceholder: true }), 'loading');
  assert.equal(resolveMatrixState({ ...base, data: populated, level: 'MASTERED' }), 'noLevelMatch');
  assert.equal(resolveMatrixState({ ...base, data: populated, isError: true }), 'ready');
  assert.equal(resolveMatrixState({ ...base, preview: 'error' }), 'error');
  assert.equal(resolveMatrixState({ ...base, preview: 'filtered' }), 'noSearchMatch');
});
