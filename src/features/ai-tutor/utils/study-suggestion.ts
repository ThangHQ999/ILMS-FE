import type { ChatMessage } from '../types';

/** Teaching moves the tutor makes when the learner is stuck: a hint, a counterexample, going back a step. */
const STRUGGLING = new Set(['SCAFFOLD', 'COUNTEREXAMPLE', 'REMEDIATE']);

/**
 * The answers under which a lesson is offered, with the concept it should teach: one per concept in a
 * conversation, so being stuck for several turns does not repeat the card.
 */
export function studySuggestions(messages: ChatMessage[]): Map<string, string> {
  const offered = new Set<string>();
  const result = new Map<string, string>();
  for (const message of messages) {
    const code = message.active_canonical_code;
    if (message.sender !== 'ai' || message.isStreaming || !code || offered.has(code)) continue;
    if (!STRUGGLING.has(message.active_strategy ?? '')) continue;
    offered.add(code);
    result.set(message.id, code);
  }
  return result;
}
