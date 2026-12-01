import assert from 'node:assert/strict';
import test from 'node:test';
import { conceptDetailSchema } from '../knowledge-graph.schema';
import { withContributionContent } from '../services/knowledge-graph.service';

const payload = {
  canonicalCode: 'CODE_A',
  contributions: [
    {
      nodes: [
        { id: 'e', kind: 'KnowledgeEntity', name: 'Dijkstra', canonicalCode: 'CODE_A', description: 'Shortest paths.' },
        { id: 'p', kind: 'Process', name: 'Run it' },
        { id: 's', kind: 'ProcessStep', name: 'Step 1', action: 'Start at the source', stepNumber: 1 },
      ],
      edges: [
        { source: 'e', target: 'p', relation: 'HAS_PROCESS' },
        { source: 'p', target: 's', relation: 'HAS_STEP' },
      ],
    },
  ],
};
const empty = () => conceptDetailSchema.parse(payload);

test('definition and processes are read from the contributing graphs', () => {
  assert.equal(empty().definition, '');
  const detail = withContributionContent(empty(), payload, 'CODE_A');
  assert.match(String(detail.definition), /Shortest paths/);
  assert.equal(detail.processes[0]?.steps[0]?.action, 'Start at the source');
});

test('another concept is never shown', () => {
  const two = {
    contributions: [{ nodes: [
      { id: 'x', kind: 'KnowledgeEntity', name: 'X', canonicalCode: 'X', description: 'x text' },
      { id: 'y', kind: 'KnowledgeEntity', name: 'Y', canonicalCode: 'Y', description: 'y text' },
    ], edges: [] }],
  };
  assert.equal(withContributionContent(empty(), two, 'CODE_A').definition, '');
  assert.match(String(withContributionContent(empty(), two, 'Y').definition), /y text/);
});

test('a response without contributions is left as it is', () => {
  const detail = empty();
  assert.equal(withContributionContent(detail, { canonicalCode: 'CODE_A' }, 'CODE_A'), detail);
});
