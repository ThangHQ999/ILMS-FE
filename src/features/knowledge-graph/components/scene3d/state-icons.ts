import type { ConceptState } from '../../model/unlock-rules';

/** Material Symbols per state, so state is never told apart by colour alone. */
export const STATE_ICON: Record<ConceptState, string | null> = {
  locked: 'lock',
  ready: 'play_circle',
  learning: 'trending_up',
  passed: 'check_circle',
  mastered: 'star',
  noQuestions: null,
};
