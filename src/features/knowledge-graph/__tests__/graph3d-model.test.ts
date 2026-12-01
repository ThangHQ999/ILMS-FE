import assert from 'node:assert/strict';
import test from 'node:test';
import { curveControl, hopDistances, layoutGraph, prerequisiteTiers, toDrawnEdges } from '../model/graph3d-model';

const IDS = new Set(['a', 'b', 'c', 'd']);
const edge = (source: string, target: string, rawRelation: string) => ({
  id: `${source}-${target}-${rawRelation}`,
  source,
  target,
  rawRelation,
});

test('prerequisite edges always point from what is learned first', () => {
  const [prerequisite, requires, dependsOn] = toDrawnEdges(
    [edge('a', 'b', 'PREREQUISITE'), edge('b', 'a', 'requires'), edge('c', 'b', 'DEPENDS_ON')],
    IDS,
  );
  assert.deepEqual([prerequisite.from, prerequisite.to, prerequisite.group], ['a', 'b', 'prerequisite']);
  assert.deepEqual([requires.from, requires.to], ['a', 'b']);
  assert.deepEqual([dependsOn.from, dependsOn.to], ['b', 'c']);
  assert.deepEqual([prerequisite.lane, requires.lane], [0, 1]);
});

test('relations are grouped, and edges to missing nodes or itself are dropped', () => {
  const drawn = toDrawnEdges(
    [edge('a', 'b', 'SOLVES'), edge('a', 'c', 'CONTRASTS_WITH'), edge('a', 'd', 'PART_OF'),
      edge('a', 'zz', 'PART_OF'), edge('a', 'a', 'PART_OF')],
    IDS,
  );
  assert.deepEqual(drawn.map((e) => [e.group, e.isDirected]), [
    ['causal', true], ['related', false], ['structure', false],
  ]);
});

test('tiers follow prerequisites and survive a loop', () => {
  const chain = toDrawnEdges([edge('a', 'b', 'PREREQUISITE'), edge('b', 'c', 'PREREQUISITE')], IDS);
  assert.deepEqual([...prerequisiteTiers(['c', 'b', 'a', 'd'], chain)].sort(),
    [['a', 0], ['b', 1], ['c', 2], ['d', 0]]);

  const loop = toDrawnEdges([edge('a', 'b', 'PREREQUISITE'), edge('b', 'a', 'PREREQUISITE')], IDS);
  assert.equal(prerequisiteTiers(['a', 'b'], loop).size, 2);
});

test('hop distances ignore direction', () => {
  const edges = toDrawnEdges([edge('b', 'a', 'PREREQUISITE'), edge('b', 'c', 'PART_OF')], IDS);
  assert.deepEqual([...hopDistances('a', edges)], [['a', 0], ['b', 1], ['c', 2]]);
});

test('every layout places every node, the same way each time', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const edges = toDrawnEdges([edge('a', 'b', 'PREREQUISITE'), edge('b', 'c', 'PREREQUISITE')], IDS);
  for (const layout of ['constellation', 'layers', 'orbit'] as const) {
    const first = layoutGraph(layout, ids, edges, 'a');
    assert.equal(first.size, 4, layout);
    assert.ok([...first.values()].flat().every(Number.isFinite), layout);
    assert.deepEqual([...first], [...layoutGraph(layout, ids, edges, 'a')], layout);
  }
  assert.deepEqual(layoutGraph('orbit', ids, edges, 'a').get('a'), [0, 0, 0]);
  const tiers = layoutGraph('layers', ids, edges, null);
  assert.ok((tiers.get('c')?.[1] ?? 0) > (tiers.get('a')?.[1] ?? 0));
});

test('two edges between the same nodes bow to different sides', () => {
  const first = curveControl([-5, 0, 0], [5, 0, 0], 0);
  const second = curveControl([-5, 0, 0], [5, 0, 0], 1);
  assert.ok(first.every(Number.isFinite));
  assert.notDeepEqual(first, second);
});
