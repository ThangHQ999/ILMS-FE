import assert from 'node:assert/strict';
import test from 'node:test';
import {
  breathWave,
  createBlinkState,
  createSaccadeState,
  createSpring,
  stepBlink,
  stepSaccade,
  stepSpring,
} from '../components/scene/owl-physics';

test('stepSpring converges to target and stays finite on large frame drops', () => {
  const spring = createSpring(0);
  for (let i = 0; i < 180; i++) {
    stepSpring(spring, 1, 180, 22, 1 / 60);
  }
  assert.ok(Math.abs(spring.value - 1) < 0.01);

  const spike = createSpring(0);
  for (let i = 0; i < 10; i++) {
    const val = stepSpring(spike, 1, 200, 18, 0.2);
    assert.ok(Number.isFinite(val));
  }
});

test('under-damped spring exhibits natural overshoot before settling', () => {
  const spring = createSpring(0);
  let maxVal = 0;
  for (let i = 0; i < 120; i++) {
    const v = stepSpring(spring, 1, 220, 10, 1 / 60);
    if (v > maxVal) maxVal = v;
  }
  assert.ok(maxVal > 1.05);
});

test('stepBlink stays within [0, 1], triggers periodic blinks, and raises lower lid for cheer', () => {
  const state = createBlinkState(0);
  let peakUpper = 0;
  for (let i = 0; i < 240; i++) {
    const time = i * (1 / 60);
    const { upper, lower } = stepBlink(state, time, 1 / 60, 'idle');
    assert.ok(upper >= 0 && upper <= 1);
    assert.ok(lower >= 0 && lower <= 1);
    if (upper > peakUpper) peakUpper = upper;
  }
  assert.ok(peakUpper > 0.7);

  const cheerState = createBlinkState(10);
  const cheer = stepBlink(cheerState, 0.1, 1 / 60, 'cheer');
  assert.ok(cheer.lower >= 0.5);
});

test('stepSaccade stays bounded when idle and resets to zero when active', () => {
  const state = createSaccadeState(0);
  for (let t = 0; t <= 12; t += 0.5) {
    const gaze = stepSaccade(state, t, true);
    assert.ok(Math.abs(gaze.x) <= 0.160001);
    assert.ok(Math.abs(gaze.y) <= 0.090001);
  }
  const active = stepSaccade(state, 13, false);
  assert.deepEqual(active, { x: 0, y: 0 });
});

test('breathWave remains bounded in [0, 1]', () => {
  for (let t = -2; t <= 10; t += 0.07) {
    const w = breathWave(t);
    assert.ok(w >= 0 && w <= 1);
  }
});
