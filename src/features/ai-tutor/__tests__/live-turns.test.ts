import assert from 'node:assert/strict';
import test from 'node:test';
import type { ChatMessage } from '../types';
import { withLiveTurn } from '../utils/live-turns';

const message = (id: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id, sender: 'ai', content: '', timestamp: '', ...extra,
});
const turn = (extra: Partial<ChatMessage> = {}) => ({ question: message('q'), answer: message('a', extra) });
const ids = (messages: ChatMessage[]) => messages.map((item) => item.id);

test('a turn the history does not have yet is added once', () => {
  assert.deepEqual(ids(withLiveTurn([message('1')], turn())), ['1', 'q', 'a']);
  assert.deepEqual(ids(withLiveTurn([message('1'), message('q')], turn())), ['1', 'q', 'a']);
});

test('an arriving answer replaces the stored copy, a finished one does not', () => {
  const stored = [message('q'), message('a', { content: 'stored' })];
  assert.equal(withLiveTurn(stored, turn({ content: 'part', isStreaming: true }))[1].content, 'part');
  assert.equal(withLiveTurn(stored, turn({ content: 'part' }))[1].content, 'stored');
});

test('without a live turn the messages are untouched', () => {
  const messages = [message('1')];
  assert.equal(withLiveTurn(messages, undefined), messages);
});
