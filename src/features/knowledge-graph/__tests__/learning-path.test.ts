import assert from 'node:assert/strict';
import test from 'node:test';
import { followedPathSchema, learningPathSchema } from '../../mastery/schemas/learning-path.schema';
import { pairKey, placePath, type LearningPathData } from '../model/learning-path';

/** Field names of the backend's LearningPathPreviewDTO. */
const payload = {
  targetConceptId: 'avl',
  alreadyMet: false,
  startConceptId: 'bst',
  nodes: [
    { conceptId: 'bst', label: 'BST', step: 1, state: 'LEARNING', score: 52, retention: 50, evidenceCount: 4, standard: 70, cloCodes: ['CLO1'], questions: 8, estimatedQuestions: 3 },
    { conceptId: 'rotation', label: 'Rotation', step: 2, state: 'NEW', score: null, retention: null, evidenceCount: 0, standard: 70, cloCodes: [], questions: 0, estimatedQuestions: 0 },
    { conceptId: 'avl', label: 'AVL', step: 3, state: 'NEW', score: null, retention: null, evidenceCount: 0, standard: 85, cloCodes: ['CLO2'], questions: 5, estimatedQuestions: 3 },
  ],
  edges: [{ source: 'bst', target: 'avl' }, { source: 'rotation', target: 'avl' }],
  estimatedQuestions: 6,
  warnings: ['FEW_QUESTIONS'],
};

test('the server answer is read as the graph needs it', () => {
  const path: LearningPathData = learningPathSchema.parse(payload);
  assert.equal(path.startConceptId, 'bst');
  assert.equal(path.nodes[1].score, null);
});

test('steps and branches are matched to the nodes on screen', () => {
  const placed = placePath(learningPathSchema.parse(payload), new Map([['bst', 'n1'], ['rotation', 'n2'], ['avl', 'n3']]));
  assert.deepEqual(placed.nodeIds, ['n1', 'n2', 'n3']);
  assert.deepEqual([...placed.pairs].sort(), [pairKey('n1', 'n3'), pairKey('n2', 'n3')].sort());
  assert.deepEqual(placed.marks.get('n3'), { step: 3, score: null, standard: 85 });
  assert.equal(placed.missingIds.size, 0);
  // A branch is not a chain: the two prerequisites are not joined to each other.
  assert.ok(!placed.pairs.has(pairKey('n1', 'n2')));
});

test('a step with no node on screen is reported, not dropped silently', () => {
  const placed = placePath(learningPathSchema.parse(payload), new Map([['avl', 'n3']]));
  assert.deepEqual([...placed.missingIds], ['bst', 'rotation']);
  assert.equal(placed.pairs.size, 0);
});

test('an older preview has no review flags; a followed path reads its goal and reviews', () => {
  assert.equal(learningPathSchema.parse(payload).nodes[0].reviewDue, false);
  assert.deepEqual(followedPathSchema.parse({ goal: null, path: null }), { goal: null, path: null });
  const followed = followedPathSchema.parse({
    goal: { targetConceptId: 'avl', standard: null, since: '2026-12-01T09:00:00+07:00' },
    path: { ...payload, nodes: [{ ...payload.nodes[0], reviewDue: true }, { ...payload.nodes[2], locked: true }] },
  });
  assert.equal(followed.goal?.targetConceptId, 'avl');
  assert.deepEqual(followed.path?.nodes.map((node) => [node.reviewDue, node.locked]), [[true, false], [false, true]]);
});

test('the class view keeps who has a score and is told apart from a student path', () => {
  assert.equal(learningPathSchema.parse(payload).classView, false);
  const view = learningPathSchema.parse({
    ...payload, classView: true, startConceptId: null,
    nodes: [{ ...payload.nodes[0], assessedStudents: 4, totalStudents: 6 }],
  });
  assert.equal(view.classView, true);
  assert.deepEqual([view.nodes[0].assessedStudents, view.nodes[0].totalStudents], [4, 6]);
});
