import assert from 'node:assert/strict';
import test from 'node:test';
import { cloSchema, createCloSchema, updateCloSchema } from '../schemas/clo.schema';
import { isValidTarget } from '../utils/clo-target';

const clo = { id: '1', code: 'CLO1', description: 'd', bloomLevel: 'APPLY' };

test('the target is read as sent and never invented', () => {
  assert.equal(cloSchema.parse({ ...clo, targetScore: 65.5 }).targetScore, 65.5);
  assert.equal(cloSchema.parse(clo).targetScore, undefined);
});

test('only 1 to 100 is accepted', () => {
  for (const good of ['1', '70', '99.5', '100']) assert.ok(isValidTarget(good), good);
  for (const bad of ['', ' ', '0', '0.5', '101', '-3', 'abc']) assert.ok(!isValidTarget(bad), bad);
  assert.equal(createCloSchema.safeParse({ ...clo, targetScore: 101 }).success, false);
});

test('an update can carry the target alone', () => {
  assert.equal(updateCloSchema.parse({ targetScore: 80 }).targetScore, 80);
});
