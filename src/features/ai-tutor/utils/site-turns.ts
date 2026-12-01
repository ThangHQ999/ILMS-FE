import type { ChatMessage } from '../types';

/**
 * Questions about the website are not part of the tutoring history the server keeps, so they are kept in this
 * browser and put back into the conversation where they were asked.
 */
export interface SiteTurn {
  id: string;
  userId: string;
  /** Null while the conversation has no tutor message yet. */
  sessionId: string | null;
  /** The tutor message the question followed; null when it came first. */
  afterId: string | null;
  question: string;
  answer: string;
  time: string;
}

const STORAGE_KEY = 'ilms_tutor_site_turns';
const MAX_KEPT = 100;

function toMessages(turn: SiteTurn): ChatMessage[] {
  const shared = { session_id: turn.sessionId ?? undefined, timestamp: turn.time, isLocal: true };
  return [
    { ...shared, id: `${turn.id}-question`, sender: 'user', content: turn.question },
    { ...shared, id: `${turn.id}-answer`, sender: 'ai', content: turn.answer, siteQuestion: turn.question },
  ];
}

/** The server's messages with the kept questions in their places; one whose place is gone goes to the end. */
export function withSiteTurns(history: ChatMessage[], turns: SiteTurn[]): ChatMessage[] {
  const known = new Set(history.map((message) => message.id));
  const after = (id: string | null) => turns.filter((turn) => turn.afterId === id).flatMap(toMessages);
  return [
    ...after(null),
    ...history.flatMap((message) => [message, ...after(message.id)]),
    ...turns.filter((turn) => turn.afterId !== null && !known.has(turn.afterId)).flatMap(toMessages),
  ];
}

// A blocked or damaged store only means nothing is kept.
function readAll(): SiteTurn[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? (stored as SiteTurn[]) : [];
  } catch {
    return [];
  }
}

function writeAll(turns: SiteTurn[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(turns.slice(-MAX_KEPT)));
  } catch {
    // The answer then lasts for this visit only.
  }
}

export function loadSiteTurns(userId: string, sessionId: string | null): SiteTurn[] {
  return userId ? readAll().filter((turn) => turn.userId === userId && turn.sessionId === sessionId) : [];
}

export function saveSiteTurn(turn: SiteTurn) {
  if (turn.userId) writeAll([...readAll(), turn]);
}

/** Questions asked before the conversation existed move into it once the tutor creates it. */
export function adoptDraftSiteTurns(userId: string, sessionId: string) {
  writeAll(readAll().map((turn) => (turn.userId === userId && turn.sessionId === null ? { ...turn, sessionId } : turn)));
}

export function clearDraftSiteTurns(userId: string) {
  writeAll(readAll().filter((turn) => turn.userId !== userId || turn.sessionId !== null));
}
