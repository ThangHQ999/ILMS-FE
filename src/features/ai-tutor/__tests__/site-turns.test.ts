import assert from 'node:assert/strict';
import test from 'node:test';
import type { ChatMessage } from '../types';
import { withSiteTurns, type SiteTurn } from '../utils/site-turns';

const message = (id: string): ChatMessage => ({ id, sender: 'ai', content: '', timestamp: '' });
const turn = (id: string, afterId: string | null): SiteTurn => ({
  id, userId: 'u', sessionId: 's', afterId, question: 'q', answer: 'a', time: '',
});

test('kept questions return to where they were asked', () => {
  const merged = withSiteTurns([message('1'), message('2')], [turn('c', '2'), turn('a', null), turn('b', '1')]);
  assert.deepEqual(merged.map((item) => item.id), [
    'a-question', 'a-answer', '1', 'b-question', 'b-answer', '2', 'c-question', 'c-answer',
  ]);
});

test('a question whose place is gone is shown at the end, once', () => {
  const merged = withSiteTurns([message('1')], [turn('a', 'missing')]);
  assert.deepEqual(merged.map((item) => item.id), ['1', 'a-question', 'a-answer']);
});
