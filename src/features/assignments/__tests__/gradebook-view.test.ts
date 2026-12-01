import assert from 'node:assert/strict';
import test from 'node:test';
import type { CourseClassGradebook } from '../schemas/classwork.schema';
import { assessmentRows, averagePercent, studentRows, summarize } from '../utils/gradebook-view';

type Assessment = CourseClassGradebook['assessments'][number];
type Student = CourseClassGradebook['students']['items'][number];

const column = (id: string, scoreMax: number | null): Assessment => ({
  id, deliveryId: `d-${id}`, title: id, type: 'ASSIGNMENT', scoreMax,
});
const assessments = [column('a', 10), column('b', 20), column('c', 10), column('d', 10), column('e', null)];
const student: Student = {
  studentId: 's', studentName: 'S',
  cells: [
    { assessmentId: 'a', status: 'GRADED', score: 8, submissionId: 'x' },
    { assessmentId: 'b', status: 'GRADED', score: 10 },
    { assessmentId: 'c', status: 'SUBMITTED', score: null },
    { assessmentId: 'e', status: 'IN_PROGRESS', score: null },
  ],
};

test('every assessment gets a row; a missing cell means not submitted', () => {
  const rows = studentRows(assessments, student);
  assert.deepEqual(rows.map((r) => r.status), ['GRADED', 'GRADED', 'SUBMITTED', 'NOT_SUBMITTED', 'IN_PROGRESS']);
  assert.equal(rows[0].scoreMax, 10);
  assert.equal(rows[0].submissionId, 'x');
});

test('the summary counts submitted, waiting and the average of graded work only', () => {
  assert.deepEqual(summarize(studentRows(assessments, student)), {
    total: 5, submitted: 3, waiting: 1, averagePercent: 65,
  });
});

test('work awaiting release counts as submitted, not as waiting for grading', () => {
  const rows = studentRows([column('a', 10)], {
    ...student, cells: [{ assessmentId: 'a', status: 'PENDING_RELEASE', score: null }],
  });
  assert.deepEqual(summarize(rows), { total: 1, submitted: 1, waiting: 0, averagePercent: null });
});

test('a score without a maximum is left out of the average', () => {
  assert.equal(averagePercent([{ score: 5, scoreMax: null }, { score: 5, scoreMax: 0 }]), null);
  assert.equal(averagePercent([{ score: 0, scoreMax: 10 }]), 0);
});

test('the by-assessment view lists every student for the chosen work', () => {
  const other: Student = { studentId: 't', studentName: 'T', cells: [] };
  const rows = assessmentRows(assessments[1], [student, other]);
  assert.deepEqual(rows.map((r) => [r.studentName, r.score, r.scoreMax, r.status]), [
    ['S', 10, 20, 'GRADED'],
    ['T', null, 20, 'NOT_SUBMITTED'],
  ]);
});
