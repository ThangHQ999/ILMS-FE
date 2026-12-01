import assert from 'node:assert/strict';
import test from 'node:test';
import type { ChatMessage } from '../types';
import { studySuggestions } from '../utils/study-suggestion';

const answer = (id: string, strategy: string, code: string | null, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id, sender: 'ai', content: '', timestamp: '', active_strategy: strategy, active_canonical_code: code, ...extra,
});

test('a lesson is offered where the learner is stuck, once for each concept', () => {
  const offered = studySuggestions([
    answer('1', 'EXPLAIN', 'avl'),
    answer('2', 'SCAFFOLD', 'avl'),
    answer('3', 'COUNTEREXAMPLE', 'avl'),
    answer('4', 'REMEDIATE', 'bst'),
    answer('5', 'ADVANCE', 'heap'),
  ]);
  assert.deepEqual([...offered], [['2', 'avl'], ['4', 'bst']]);
});

test('nothing is offered while answering, without a concept, or for the learner', () => {
  assert.equal(studySuggestions([
    answer('1', 'SCAFFOLD', 'avl', { isStreaming: true }),
    answer('2', 'SCAFFOLD', null),
    answer('3', 'SCAFFOLD', 'avl', { sender: 'user' }),
  ]).size, 0);
});
