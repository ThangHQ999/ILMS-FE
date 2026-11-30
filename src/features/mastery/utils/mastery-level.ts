/**
 * Presentation of mastery levels. Mastery itself is computed by the backend: prefer its
 * `masteryStatus`; deriving a level from a percentage is only for values sent without one.
 */
import type { MasteryEngine, MasteryStatus } from '../schemas/mastery.schema';

export const MASTERY_LEVELS = [
  'NOT_STARTED',
  'WEAK',
  'DEVELOPING',
  'PROFICIENT',
  'MASTERED',
] as const satisfies readonly MasteryStatus[];

interface LevelMeta {
  /** Material Symbols glyph: levels must not be told apart by color alone. */
  icon: string;
  className: string;
}

export const MASTERY_LEVEL_META: Record<MasteryStatus, LevelMeta> = {
  NOT_STARTED: { icon: 'radio_button_unchecked', className: 'bg-muted text-muted-foreground' },
  WEAK: { icon: 'error', className: 'bg-destructive text-destructive-foreground' },
  DEVELOPING: { icon: 'trending_up', className: 'bg-warning-container text-on-warning-container' },
  PROFICIENT: { icon: 'check_circle', className: 'bg-success-container text-on-success-container' },
  // No theme token exists for teal, so this one level uses the palette with a dark variant.
  MASTERED: {
    icon: 'workspace_premium',
    className: 'bg-teal-200 text-teal-950 dark:bg-teal-900 dark:text-teal-100',
  },
};

/** Thin diagonal hatching that marks "no evidence yet" without relying on color. */
export const NOT_STARTED_PATTERN =
  'repeating-linear-gradient(45deg, transparent, transparent 4px, color-mix(in srgb, currentColor 18%, transparent) 4px, color-mix(in srgb, currentColor 18%, transparent) 5px)';

/** `MASTERED` starts at 85 with the EMA engine and at 90 with the current latest-accuracy one. */
export function masteredThreshold(engine: MasteryEngine): number {
  return engine === 'ema' ? 85 : 90;
}

export function getMasteryLevel(
  percent: number | null | undefined,
  engine?: MasteryEngine
): MasteryStatus {
  if (percent == null || !Number.isFinite(percent)) return 'NOT_STARTED';
  if (percent >= masteredThreshold(engine)) return 'MASTERED';
  if (percent >= 70) return 'PROFICIENT';
  if (percent >= 40) return 'DEVELOPING';
  return 'WEAK';
}

/** Weakest first; concepts without evidence go last because there is nothing to act on yet. */
export function compareByMastery(
  a: { masteryPercent?: number | null },
  b: { masteryPercent?: number | null }
): number {
  if (a.masteryPercent == null) return b.masteryPercent == null ? 0 : 1;
  if (b.masteryPercent == null) return -1;
  return a.masteryPercent - b.masteryPercent;
}
