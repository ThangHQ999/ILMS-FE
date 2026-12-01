import assert from 'node:assert/strict';
import test from 'node:test';
import en from '../../../messages/en.json';
import vi from '../../../messages/vi.json';
import { authErrorKey, verificationFailure } from '../utils/auth-errors';

test('known backend codes have wording in both languages', () => {
  for (const code of ['EMAIL_NOT_VERIFIED', 'USER_DISABLED', 'OAUTH_EMAIL_NOT_FOUND', 'EMAIL_EXISTED']) {
    const key = authErrorKey(code)!;
    assert.ok(vi.auth.verification[key] && en.auth.verification[key], code);
  }
  assert.equal(authErrorKey('SOMETHING_ELSE'), null);
  assert.equal(authErrorKey('toString'), null);
  assert.equal(authErrorKey(null), null);
});

test('a bad link is told apart from a closed account and an unreachable server', () => {
  assert.equal(verificationFailure({ errorCode: 'TOKEN_EXPIRED' }), 'invalid');
  assert.equal(verificationFailure({ errorCode: 'INVALID_OR_EXPIRED_TOKEN' }), 'invalid');
  assert.equal(verificationFailure({ errorCode: 'USER_DISABLED' }), 'disabled');
  assert.equal(verificationFailure(new Error('Network Error')), 'unreachable');
});
