import assert from 'node:assert/strict';
import test from 'node:test';
import { coverEllipsoid, faceRings, mixColor } from '../components/scene/owl-feathers';

test('feathers lie along the surface and bare spots stay bare', () => {
  const feathers = coverEllipsoid({
    radii: [1, 1.2, 0.9], count: 200, length: 0.3, width: 0.15,
    color: (point) => (point[2] > 0.5 ? null : '#ffffff'),
  });
  assert.ok(feathers.length > 100 && feathers.length < 200);
  for (const feather of feathers) {
    const along = feather.along[0] * feather.out[0] + feather.along[1] * feather.out[1] + feather.along[2] * feather.out[2];
    assert.ok(Math.abs(along) < 1e-6);
    assert.ok(Math.abs(Math.hypot(...feather.along) - 1) < 1e-6);
    assert.ok(feather.position[2] < 0.6);
  }
});

test('each face disc stays on its own side', () => {
  const left = faceRings({ eye: [-0.42, 0.08], headRadii: [1.2, 1.07, 1.05], rings: 4, inner: '#ffffff', outer: '#000000' });
  assert.ok(left.length > 40);
  assert.ok(left.every((feather) => feather.position[0] < 0.05 && Number.isFinite(feather.position[2])));
});

test('colours are mixed channel by channel', () => {
  assert.equal(mixColor('#000000', '#ff8000', 0.5), '#804000');
  assert.equal(mixColor('#102030', '#ffffff', -1), '#102030');
});
