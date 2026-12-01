import assert from 'node:assert/strict';
import test from 'node:test';
import { canDrawMascot, chooseTier, lowerTier, type DeviceSignals } from '../render-tier';

const strong: DeviceSignals = {
  webgl: 'ok', hasReducedMotion: false, isSavingData: false, memoryGb: 8, cores: 12, width: 1440,
};
const auto = (change: Partial<DeviceSignals>) => chooseTier({ ...strong, ...change }, 'auto');

test('a strong desktop gets everything, a phone or a middling machine a lighter version', () => {
  assert.equal(auto({}), 'full');
  assert.equal(auto({ width: 390 }), 'lite');
  assert.equal(auto({ cores: 6 }), 'lite');
  assert.equal(auto({ memoryGb: undefined, cores: undefined }), 'full');
});

test('weak or reluctant devices get no 3D', () => {
  for (const change of [
    { webgl: 'none' }, { webgl: 'software' }, { hasReducedMotion: true }, { isSavingData: true },
    { memoryGb: 4 }, { cores: 4 },
  ] as Partial<DeviceSignals>[]) {
    assert.equal(auto(change), 'static', JSON.stringify(change));
  }
});

test('the visitor’s switch outranks the guess, but cannot draw without WebGL', () => {
  assert.equal(chooseTier(strong, 'off'), 'static');
  assert.equal(chooseTier({ ...strong, cores: 2 }, 'on'), 'full');
  assert.equal(chooseTier({ ...strong, width: 390 }, 'on'), 'lite');
  assert.equal(chooseTier({ ...strong, webgl: 'none' }, 'on'), 'static');
});

test('slowness steps down one level at a time', () => {
  assert.equal(lowerTier('full'), 'lite');
  assert.equal(lowerTier('lite'), 'static');
  assert.equal(lowerTier('static'), 'static');
});

test('the small mascot survives reduced motion but not a weak machine or an "off"', () => {
  assert.equal(canDrawMascot({ ...strong, hasReducedMotion: true }, 'auto'), true);
  for (const change of [{ cores: 4 }, { memoryGb: 4 }, { isSavingData: true }, { webgl: 'software' }] as Partial<DeviceSignals>[]) {
    assert.equal(canDrawMascot({ ...strong, ...change }, 'auto'), false, JSON.stringify(change));
  }
  assert.equal(canDrawMascot(strong, 'off'), false);
  assert.equal(canDrawMascot({ ...strong, cores: 2 }, 'on'), true);
  assert.equal(canDrawMascot({ ...strong, webgl: 'none' }, 'on'), false);
});
