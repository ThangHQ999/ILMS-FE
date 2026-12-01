import type { ChatMessage } from '../types';

/**
 * The latest turn of each conversation, kept outside the page: an answer keeps arriving after the page is
 * left, and shows up (still growing, if it is) when the conversation is opened again. Memory only.
 */
export interface LiveTurn {
  question: ChatMessage;
  answer: ChatMessage;
}

const turns = new Map<string, LiveTurn>();
const listeners = new Set<() => void>();

function changed() {
  listeners.forEach((listener) => listener());
}

export function subscribeLiveTurns(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function getLiveTurn(key: string): LiveTurn | undefined {
  return turns.get(key);
}

export function setLiveTurn(key: string, turn: LiveTurn) {
  turns.set(key, turn);
  changed();
}

export function clearLiveTurn(key: string) {
  if (turns.delete(key)) changed();
}

/**
 * The messages with the live turn in them. While it is arriving it replaces what is there; afterwards the
 * history's own copy wins.
 */
export function withLiveTurn(messages: ChatMessage[], turn: LiveTurn | undefined): ChatMessage[] {
  if (!turn) return messages;
  const { question, answer } = turn;
  const hasQuestion = messages.some((message) => message.id === question.id);
  const kept = messages.find((message) => message.id === answer.id);
  if (kept) {
    if (!answer.isStreaming) return messages;
    return messages.map((message) => (message.id === answer.id ? answer : message));
  }
  return [...messages, ...(hasQuestion ? [] : [question]), answer];
}
