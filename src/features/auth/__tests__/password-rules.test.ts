import assert from 'node:assert/strict';
import test from 'node:test';
import en from '../../../messages/en.json';
import vi from '../../../messages/vi.json';
import { registerInputSchema, resetPasswordInputSchema } from '../schemas/auth.schema';
import { missingPasswordRules, PASSWORD_RULES } from '../utils/password-rules';

const form = (password: string) => ({
  lastName: 'A', firstName: 'B', email: 'a@example.com', password, confirmPassword: password, termsAccepted: true,
});
const passwordErrors = (password: string) =>
  registerInputSchema.safeParse(form(password)).error?.issues.filter((issue) => issue.path[0] === 'password') ?? [];

test('each missing level is named', () => {
  assert.deepEqual(missingPasswordRules('abc'), ['length', 'mixedCase', 'digit', 'symbol']);
  assert.deepEqual(missingPasswordRules('abcdefgh'), ['mixedCase', 'digit', 'symbol']);
  assert.deepEqual(missingPasswordRules('Abcdefg1'), ['symbol']);
});

test('registration is refused until all four levels are met', () => {
  assert.equal(passwordErrors('Abcdefg1')[0].message, 'validation.passwordWeak');
  assert.equal(passwordErrors('').length, 1);
  for (const password of ['Abcdef1!', 'Abcdef1_', 'Abcdef1-', 'Đường-Số1']) {
    assert.deepEqual(passwordErrors(password), [], password);
  }
});

test('resetting a password asks for the same four levels', () => {
  const reset = (newPassword: string) =>
    resetPasswordInputSchema.safeParse({ token: 't', newPassword, confirmPassword: newPassword });
  assert.equal(reset('abcdefgh').error?.issues[0].message, 'validation.passwordWeak');
  assert.equal(reset('Abcdef1!').success, true);
});

test('both languages can name every level', () => {
  for (const messages of [vi, en]) {
    assert.ok(messages.validation.passwordWeak.includes('{missing}'));
    assert.deepEqual(Object.keys(messages.validation.passwordRule), Object.keys(PASSWORD_RULES));
  }
});
