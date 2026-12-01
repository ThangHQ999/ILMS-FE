import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldKind, hasNewErrors, moodOf } from '../components/scene/owl-mood';

test('the owl covers its eyes for a password and peeks when it is shown', () => {
  assert.equal(moodOf('password', false, null), 'cover');
  assert.equal(moodOf('password', true, null), 'peek');
  assert.equal(moodOf('text', false, null), 'watch');
  assert.equal(moodOf('none', false, null), 'idle');
  assert.equal(moodOf('password', false, 'shake'), 'shake');
});

test('a shown password is still a password field', () => {
  assert.equal(fieldKind('password', 'text'), 'password');
  assert.equal(fieldKind('confirmPassword', 'password'), 'password');
  assert.equal(fieldKind('email', 'email'), 'text');
  assert.equal(fieldKind('rememberMe', 'checkbox'), 'none');
  assert.equal(fieldKind('', 'submit'), 'none');
});

test('it shakes for new errors, not when one is being fixed', () => {
  assert.deepEqual(hasNewErrors(0, { email: 'x', password: 'y' }), { count: 2, isNew: true });
  assert.deepEqual(hasNewErrors(2, { email: undefined, password: 'y' }), { count: 1, isNew: false });
  assert.deepEqual(hasNewErrors(0, {}), { count: 0, isNew: false });
});
