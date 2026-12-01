import type { OwlMood } from './owl-mood';

export interface SpringState {
  value: number;
  velocity: number;
}

export function createSpring(initial = 0): SpringState {
  return { value: initial, velocity: 0 };
}

/**
 * Semi-implicit Euler damped spring with dt clamping and sub-stepping
 * so frame drops never cause numerical blowup.
 */
export function stepSpring(
  state: SpringState,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  if (clampedDt === 0) return state.value;

  const substeps = clampedDt > 0.025 ? 2 : 1;
  const h = clampedDt / substeps;

  for (let i = 0; i < substeps; i++) {
    const accel = stiffness * (target - state.value) - damping * state.velocity;
    state.velocity += accel * h;
    state.value += state.velocity * h;
  }

  return state.value;
}

export interface BlinkState {
  nextBlinkAt: number;
  blinkStartAt: number;
  doubleBlinkQueued: boolean;
  seed: number;
}

export function createBlinkState(initialTime = 0): BlinkState {
  return {
    nextBlinkAt: initialTime + 2.6,
    blinkStartAt: -10,
    doubleBlinkQueued: false,
    seed: 1,
  };
}

function nextPseudoRandom(seed: number): { nextSeed: number; value: number } {
  const nextSeed = (seed * 1664525 + 1013904223) >>> 0;
  return { nextSeed, value: nextSeed / 4294967296 };
}

function moodBaseLids(mood: OwlMood): { upper: number; lower: number } {
  switch (mood) {
    case 'cheer':
      return { upper: 0.06, lower: 0.56 };
    case 'peek':
      return { upper: 0.22, lower: 0.16 };
    case 'shake':
      return { upper: 0.28, lower: 0.20 };
    case 'watch':
      return { upper: 0.0, lower: 0.05 };
    case 'cover':
      return { upper: 0.35, lower: 0.10 };
    case 'hop':
      return { upper: 0.0, lower: 0.22 };
    case 'idle':
    default:
      return { upper: 0.04, lower: 0.04 };
  }
}

const BLINK_CLOSE_S = 0.065;
const BLINK_OPEN_S = 0.13;
const BLINK_TOTAL_S = BLINK_CLOSE_S + BLINK_OPEN_S;

/**
 * Computes natural [0..1] upper/lower eyelid closure blending mood posture
 * with deterministic pseudo-random blinks and occasional double-blinks.
 */
export function stepBlink(
  state: BlinkState,
  time: number,
  _dt: number,
  mood: OwlMood
): { upper: number; lower: number } {
  const base = moodBaseLids(mood);

  if (time >= state.nextBlinkAt) {
    state.blinkStartAt = time;
    if (state.doubleBlinkQueued) {
      state.doubleBlinkQueued = false;
      const r = nextPseudoRandom(state.seed);
      state.seed = r.nextSeed;
      state.nextBlinkAt = time + 2.4 + r.value * 2.8;
    } else {
      const r1 = nextPseudoRandom(state.seed);
      const r2 = nextPseudoRandom(r1.nextSeed);
      state.seed = r2.nextSeed;
      const isDouble = mood !== 'cheer' && r1.value < 0.22;
      if (isDouble) {
        state.doubleBlinkQueued = true;
        state.nextBlinkAt = time + BLINK_TOTAL_S + 0.06;
      } else {
        state.nextBlinkAt = time + 2.4 + r2.value * 2.8;
      }
    }
  }

  let blinkAmount = 0;
  const elapsed = time - state.blinkStartAt;
  if (elapsed >= 0 && elapsed < BLINK_TOTAL_S) {
    if (elapsed < BLINK_CLOSE_S) {
      const t = elapsed / BLINK_CLOSE_S;
      blinkAmount = t * t;
    } else {
      const t = (elapsed - BLINK_CLOSE_S) / BLINK_OPEN_S;
      const inv = 1 - t;
      blinkAmount = inv * inv;
    }
  }

  // Soften blinks slightly during smiling cheer so the eye stays joyful
  const blinkStrength = mood === 'cheer' ? 0.55 : 1;
  const effectiveBlink = blinkAmount * blinkStrength;

  const upper = Math.min(1, Math.max(0, base.upper + (1 - base.upper) * effectiveBlink));
  const lower = Math.min(1, Math.max(0, base.lower + (0.28 - base.lower) * Math.max(0, effectiveBlink - 0.35)));

  return { upper, lower };
}

export interface SaccadeState {
  nextMoveAt: number;
  x: number;
  y: number;
  seed: number;
}

export function createSaccadeState(initialTime = 0): SaccadeState {
  return {
    nextMoveAt: initialTime + 1.8,
    x: 0,
    y: 0,
    seed: 17,
  };
}

/**
 * Generates subtle micro eye-darts when the owl is idle so its gaze feels alive.
 */
export function stepSaccade(
  state: SaccadeState,
  time: number,
  isIdle: boolean
): { x: number; y: number } {
  if (!isIdle) {
    state.x = 0;
    state.y = 0;
    return { x: 0, y: 0 };
  }

  if (time >= state.nextMoveAt) {
    const rx = nextPseudoRandom(state.seed);
    const ry = nextPseudoRandom(rx.nextSeed);
    const rt = nextPseudoRandom(ry.nextSeed);
    state.seed = rt.nextSeed;
    state.x = (rx.value * 2 - 1) * 0.16;
    state.y = (ry.value * 2 - 1) * 0.09;
    state.nextMoveAt = time + 1.8 + rt.value * 1.6;
  }

  return { x: state.x, y: state.y };
}

/**
 * Asymmetric organic breathing wave in [0, 1] (~0.32 Hz, quicker inhale, gentle exhale).
 */
export function breathWave(time: number): number {
  const phase = ((time * 0.32) % 1 + 1) % 1;
  // Inhale during first 38% of cycle, exhale during remaining 62%
  const raw =
    phase < 0.38
      ? 0.5 - 0.5 * Math.cos((phase / 0.38) * Math.PI)
      : 0.5 + 0.5 * Math.cos(((phase - 0.38) / 0.62) * Math.PI);
  return Math.min(1, Math.max(0, raw));
}
