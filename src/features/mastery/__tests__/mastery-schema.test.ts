import assert from 'node:assert/strict';
import test from 'node:test';
import { api } from '@/lib/axios';
import {
  classGapsSchema,
  classHeatmapSchema,
  graphHeatmapSchema,
  masteryDeltaSchema,
  practiceResultSchema,
  recommendationsSchema,
  studentMasterySchema,
} from '../schemas/mastery.schema';
import { getClassHeatmap } from '../services/mastery.service';
import { CELL, GAPS, HEATMAP, STUDENT } from './mastery-fixtures';

test('responses without the new fields (current backend) parse', () => {
  const heatmap = classHeatmapSchema.parse(HEATMAP);
  assert.equal(heatmap.students.isLast, false);
  assert.equal(heatmap.students.items[0].conceptMastery[0].retention, undefined);
  assert.equal(classGapsSchema.parse(GAPS).gaps[0].noQuestionAvailable, undefined);
  assert.equal(studentMasterySchema.parse(STUDENT).engine, undefined);
});

test('new fields are read when sent, and as null when the old engine sends nulls', () => {
  const extended = studentMasterySchema.parse({
    ...STUDENT,
    engine: 'ema',
    forgettingCount: 1,
    dueCount: 2,
    classAverageOverall: null,
    concepts: [
      {
        ...STUDENT.concepts[0],
        retention: 30.2,
        isForgetting: true,
        nextReviewAt: '2026-11-25T00:00:00+07:00',
        inGraph: false,
        trendPoints: [{ date: '2026-11-20', mastery: 45 }],
        practiceEvidence: [
          {
            sessionId: 'p1',
            questionId: 'qq9',
            submittedAt: '2026-11-21T09:00:00+07:00',
            correct: true,
            difficulty: 'EASY',
          },
        ],
        evidence: [
          {
            ...STUDENT.concepts[0].evidence[0],
            source: 'EXAM',
            difficulty: 'HARD',
            questionPreview: 'Rotate…',
          },
        ],
      },
    ],
  });
  assert.equal(extended.concepts[0].isForgetting, true);
  assert.equal(extended.concepts[0].evidence[0].source, 'EXAM');
  assert.equal(extended.classAverageOverall, null);

  const nulls = classHeatmapSchema.parse({
    ...HEATMAP,
    students: {
      ...HEATMAP.students,
      items: [
        {
          ...HEATMAP.students.items[0],
          forgettingCount: null,
          conceptMastery: [
            { ...CELL, retention: null, isForgetting: null, nextReviewAt: null, inGraph: null },
          ],
        },
      ],
    },
  });
  assert.equal(nulls.students.items[0].forgettingCount, null);
});

test('unknown optional enum values degrade, a missing required field fails', () => {
  const odd = studentMasterySchema.parse({
    ...STUDENT,
    engine: 'future-engine',
    concepts: [
      {
        ...STUDENT.concepts[0],
        evidence: [{ ...STUDENT.concepts[0].evidence[0], source: 'LAB' }],
      },
    ],
  });
  assert.equal(odd.engine, null);
  assert.equal(odd.concepts[0].evidence[0].source, null);
  assert.equal(classHeatmapSchema.safeParse({ ...HEATMAP, students: undefined }).success, false);
});

test('contract samples for later phases parse', () => {
  const item = {
    conceptId: 'INGESTION_x',
    conceptName: 'AVL',
    before: null,
    after: 38.3,
    statusBefore: null,
    statusAfter: 'WEAK',
    correct: 0,
    total: 1,
  };
  assert.ok(masteryDeltaSchema.parse({ attemptId: 'a', available: true, reason: null, items: [item] }));
  assert.equal(
    masteryDeltaSchema.parse({ attemptId: 'a', available: false, reason: 'ENGINE_DISABLED', items: [] })
      .reason,
    'ENGINE_DISABLED'
  );
  assert.ok(
    graphHeatmapSchema.parse({
      courseId: 'c',
      classId: 'k',
      scope: 'CLASS_AVERAGE',
      studentId: null,
      nodes: [
        {
          id: 'x',
          conceptId: 'x',
          label: 'AVL',
          category: 'General',
          mastery: {
            masteryPercent: null,
            masteryStatus: 'NOT_STARTED',
            retention: null,
            isForgetting: null,
            evidenceCount: 0,
            assessedStudents: 0,
            totalStudents: 10,
          },
          hasQuestions: false,
        },
      ],
      edges: [{ id: 'a->b:REQUIRES', source: 'a', target: 'b', relation: 'REQUIRES', isPrerequisite: true }],
      rootCauseHints: [{ conceptId: 'x', weakPrerequisiteIds: ['y'] }],
    })
  );
  assert.ok(
    recommendationsSchema.parse({
      generatedAt: '2026-11-29T10:00:00+07:00',
      enabled: true,
      items: [
        {
          id: 'REVIEW_DUE:x',
          type: 'REVIEW_DUE',
          actionType: 'PRACTICE',
          conceptIds: ['x'],
          conceptNames: ['AVL'],
          reasonCode: 'DUE_DAYS',
          reasonParams: { days: 9 },
          priority: 98,
          dueSince: null,
          masteryPercent: 38.3,
          masteryStatus: 'WEAK',
          estimatedQuestions: 6,
          existingSessionId: null,
        },
      ],
    })
  );
  assert.ok(
    practiceResultSchema.parse({
      sessionId: 's',
      status: 'SUBMITTED',
      scorePercent: 50,
      correctCount: 1,
      total: 2,
      items: [
        {
          questionId: 'q',
          correct: false,
          selectedOptionId: null,
          correctOptionId: 'o',
          explanation: null,
          conceptIds: ['x'],
        },
      ],
      masteryDelta: [item],
    })
  );
});

test('heatmap request sends paging and only a non-blank search', async () => {
  const sent: Array<Record<string, unknown>> = [];
  api.defaults.adapter = async (config) => {
    sent.push(config.params);
    return {
      data: { status: 200, message: 'OK', data: HEATMAP, timestamp: '' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
  const base = { classId: 'k1', courseId: 'c1', page: 1, size: 50 };
  await getClassHeatmap({ ...base, search: '  ' });
  await getClassHeatmap({ ...base, search: ' an ' });
  assert.deepEqual(sent[0], { courseId: 'c1', page: 1, size: 50 });
  assert.deepEqual(sent[1], { courseId: 'c1', page: 1, size: 50, search: 'an' });
});
