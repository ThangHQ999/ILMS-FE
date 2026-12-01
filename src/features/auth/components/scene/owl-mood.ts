/**
 * What the owl does. It is told only which kind of field has the focus and how things went, never what was
 * typed.
 */
export type OwlField = 'none' | 'text' | 'password';
export type OwlReaction = 'shake' | 'cheer' | 'hop';
export type OwlMood = 'idle' | 'watch' | 'cover' | 'peek' | OwlReaction;

/** How long each reaction plays, in milliseconds. */
export const REACTION_MS: Record<OwlReaction, number> = { shake: 900, cheer: 1200, hop: 700 };

export function moodOf(field: OwlField, isPasswordShown: boolean, reaction: OwlReaction | null): OwlMood {
  if (reaction) return reaction;
  if (field === 'password') return isPasswordShown ? 'peek' : 'cover';
  return field === 'text' ? 'watch' : 'idle';
}

export function fieldKind(name: string, type: string): OwlField {
  // The name, not the type: a shown password has the type "text".
  if (/password/i.test(name)) return 'password';
  return type === 'checkbox' || type === 'submit' || type === 'button' || !name ? 'none' : 'text';
}

/** Whether a form's messages call for a shake: only when there are more of them than before. */
export function hasNewErrors(before: number, errors: object): { count: number; isNew: boolean } {
  const count = Object.values(errors).filter(Boolean).length;
  return { count, isNew: count > before };
}
