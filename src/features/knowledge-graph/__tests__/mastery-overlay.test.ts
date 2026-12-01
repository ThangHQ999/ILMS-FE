import assert from 'node:assert/strict';
import test from 'node:test';
import { applyMastery, mergeEdges } from '../model/mastery-overlay';

const concepts = [
  { id: 'A', label: 'a', percent: 40, evidenceCount: 2, hasQuestions: true },
  { id: 'B', label: 'b', hasQuestions: true },
];
const links = [{ id: 'l1', source: 'A', target: 'B', relation: 'PREREQUISITE', isPrerequisite: true }];

test('nodes are matched by canonical code, and detail nodes are left alone', () => {
  const applied = applyMastery(
    [
      { id: 'n1', canonicalCode: 'A' },
      { id: 'n1-definition', canonicalCode: 'A', isAuxiliary: true },
      { id: 'B' },
      { id: 'topic', canonicalCode: 'T' },
    ],
    concepts,
    links,
    true,
  );
  assert.deepEqual([...applied.progressByNodeId].map(([id, p]) => [id, p.state, p.percent]), [
    ['n1', 'learning', 40],
    ['B', 'locked', 0],
  ]);
  assert.deepEqual(applied.prerequisiteEdges, [
    { id: 'mastery:l1', source: 'n1', target: 'B', rawRelation: 'PREREQUISITE' },
  ]);
});

test('a prerequisite already drawn by the graph is replaced, other relations stay', () => {
  const applied = applyMastery([{ id: 'A' }, { id: 'B' }], concepts, links, false);
  const { kept, added } = mergeEdges(
    [
      { id: 'same', source: 'B', target: 'A', rawRelation: 'REQUIRES' },
      { id: 'other', source: 'A', target: 'B', rawRelation: 'PART_OF' },
    ],
    applied.prerequisiteEdges,
  );
  assert.deepEqual(kept.map((e) => e.id), ['other']);
  assert.equal(added.length, 1);
  assert.equal(applied.progressByNodeId.get('B')?.state, 'ready');
});

test('a graph from another course matches nothing', () => {
  const applied = applyMastery([{ id: 'x' }], concepts, links, true);
  assert.equal(applied.progressByNodeId.size, 0);
  assert.equal(applied.prerequisiteEdges.length, 0);
});
