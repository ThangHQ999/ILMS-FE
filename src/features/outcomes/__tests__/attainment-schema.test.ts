/** Payloads use the field names of the backend DTOs in `dto/attainment`. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classOutcomeAttainmentSchema,
  studentOutcomeAttainmentSchema,
} from '../schemas/outcome-attainment.schema';

const classPayload = {
  classId: 'c1',
  className: 'Class',
  courseId: 'co1',
  courseTitle: 'Course',
  overallAttainmentRate: 61.5,
  clos: [
    {
      cloId: 'clo1', code: 'CLO1', description: 'Trees', bloomLevel: 'APPLY', targetScore: 60,
      classAverageScore: 65.5, classAverageStatus: 'MET', metCount: 3, belowCount: 1,
      totalStudents: 5, metPercentage: 60, linkedPlos: [],
    },
  ],
  ploSummary: [
    { ploId: 'p1', code: 'PLO1', description: 'Design', indirectAttainment: 65.5, contributingCloCount: 1, status: 'APPROACHING' },
  ],
};

test('the class report keeps every outcome the server sends', () => {
  const report = classOutcomeAttainmentSchema.parse(classPayload);
  assert.equal(report.courseName, 'Course');
  assert.equal(report.totalStudents, 5);
  assert.deepEqual(
    [report.cloAttainments[0]].map((c) => [c.cloCode, c.cloName, c.targetScore, c.averageAttainmentScore, c.attainmentRate, c.studentsMetCount, c.status]),
    [['CLO1', 'Trees', 60, 65.5, 60, 3, 'MET']],
  );
  assert.deepEqual(
    [report.ploSummaries[0].ploCode, report.ploSummaries[0].averageAttainmentScore, report.ploSummaries[0].status],
    ['PLO1', 65.5, 'APPROACHING'],
  );
});

test('a target the server does not send stays unknown instead of becoming 70', () => {
  const older = { ...classPayload, clos: [{ ...classPayload.clos[0], targetScore: undefined }] };
  assert.equal(classOutcomeAttainmentSchema.parse(older).cloAttainments[0].targetScore, null);
});

test('a student report with null names, no evidence and no programme outcomes parses', () => {
  const report = studentOutcomeAttainmentSchema.parse({
    studentId: 's1', studentName: 'Student', avatarUrl: null, classId: 'c1', className: 'Class',
    courseId: 'co1', courseTitle: 'Course', overallAttainmentRate: 0, metCloCount: 0, totalCloCount: 1,
    cloAttainments: [
      {
        cloId: 'clo1', code: 'CLO1', description: null, bloomLevel: 'APPLY', targetScore: 70,
        attainmentScore: 0, attainmentStatus: 'NOT_ASSESSED', evidenceCount: 0, lastCalculatedAt: null,
        conceptBreakdown: [{ conceptId: 'k', conceptName: 'AVL', mastery: 33.3, weight: 1 }],
      },
    ],
    ploAttainments: [{ ploId: 'p1', code: 'PLO1', description: 'Design', indirectScore: 0, status: 'NOT_ASSESSED' }],
  });
  const outcome = report.cloAttainments[0];
  assert.deepEqual([outcome.cloCode, outcome.status, outcome.evidenceCount], ['CLO1', 'NOT_ASSESSED', 0]);
  assert.equal(outcome.conceptBreakdowns[0].accuracy, 33.3);
  assert.equal(report.ploAttainments[0].calculatedScore, 0);
});

test('an empty course gives an empty report, not an error', () => {
  const report = classOutcomeAttainmentSchema.parse({ classId: 'c1', courseId: 'co1', clos: [], ploSummary: [] });
  assert.deepEqual([report.cloAttainments.length, report.totalStudents], [0, 0]);
});
