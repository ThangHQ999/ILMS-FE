import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatUserDisplayName,
  getGreetingTimeSlot,
  getRedirectDestinationKind,
  getUserInitials,
  getUserRoleKey,
  resolveTransitionTiming,
} from '../utils/login-success';

test('formatUserDisplayName combines Vietnamese name parts and trims whitespace', () => {
  assert.equal(
    formatUserDisplayName({
      lastName: ' Nguyễn ',
      middleName: ' Văn ',
      firstName: ' An ',
      email: 'an@example.com',
    }),
    'Nguyễn Văn An',
  );

  assert.equal(
    formatUserDisplayName({
      lastName: 'Trần',
      middleName: null,
      firstName: 'Khánh',
      email: 'khanh@example.com',
    }),
    'Trần Khánh',
  );
});

test('formatUserDisplayName falls back to email local part when name is empty', () => {
  assert.equal(
    formatUserDisplayName({
      lastName: '',
      middleName: '',
      firstName: '  ',
      email: 'hocvien.ilms@example.com',
    }),
    'hocvien.ilms',
  );

  assert.equal(
    formatUserDisplayName({
      lastName: '',
      middleName: null,
      firstName: '',
      email: 'plain-identifier',
    }),
    'plain-identifier',
  );
});

test('getUserInitials uses lastName + firstName when both present, else first two chars', () => {
  assert.equal(
    getUserInitials({
      lastName: 'nguyễn',
      middleName: 'văn',
      firstName: 'bình',
      email: 'binh@example.com',
    }),
    'NB',
  );

  assert.equal(
    getUserInitials({
      lastName: 'Đỗ',
      middleName: null,
      firstName: 'Ánh',
      email: 'anh@example.com',
    }),
    'ĐÁ',
  );

  assert.equal(
    getUserInitials({
      lastName: '',
      middleName: null,
      firstName: '',
      email: 'thanghq@example.com',
    }),
    'TH',
  );
});

test('getGreetingTimeSlot handles morning, afternoon, and evening boundaries', () => {
  assert.equal(getGreetingTimeSlot(new Date(2026, 0, 1, 0, 0)), 'morning');
  assert.equal(getGreetingTimeSlot(new Date(2026, 0, 1, 11, 59)), 'morning');
  assert.equal(getGreetingTimeSlot(new Date(2026, 0, 1, 12, 0)), 'afternoon');
  assert.equal(getGreetingTimeSlot(new Date(2026, 0, 1, 17, 59)), 'afternoon');
  assert.equal(getGreetingTimeSlot(new Date(2026, 0, 1, 18, 0)), 'evening');
  assert.equal(getGreetingTimeSlot(new Date(2026, 0, 1, 23, 30)), 'evening');
});

test('getRedirectDestinationKind classifies onboarding, class, dashboard, and custom routes', () => {
  assert.equal(getRedirectDestinationKind('/onboarding'), 'onboarding');
  assert.equal(getRedirectDestinationKind('/onboarding/welcome?step=1'), 'onboarding');
  assert.equal(getRedirectDestinationKind('/classes?code=ABC123'), 'class');
  assert.equal(getRedirectDestinationKind('/classes/join?code=XYZ'), 'class');
  assert.equal(getRedirectDestinationKind('/dashboard'), 'dashboard');
  assert.equal(getRedirectDestinationKind('/dashboard/courses?tab=mine'), 'dashboard');
  assert.equal(getRedirectDestinationKind('/dashboard-preview'), 'custom');
  assert.equal(getRedirectDestinationKind('/courses/123'), 'custom');
});

test('getUserRoleKey maps known backend role names case-insensitively', () => {
  assert.equal(getUserRoleKey('ROLE_ADMIN'), 'admin');
  assert.equal(getUserRoleKey('admin'), 'admin');
  assert.equal(getUserRoleKey('ROLE_TEACHER'), 'teacher');
  assert.equal(getUserRoleKey('INSTRUCTOR'), 'teacher');
  assert.equal(getUserRoleKey('ROLE_USER'), 'student');
  assert.equal(getUserRoleKey('STUDENT'), 'student');
  assert.equal(getUserRoleKey('GUEST'), null);
  assert.equal(getUserRoleKey(null), null);
});

test('resolveTransitionTiming adapts durations for login, OAuth callback, and reduced motion', () => {
  assert.deepEqual(resolveTransitionTiming(false), {
    revealDelayMs: 240,
    dissolveStartMs: 1150,
    totalMs: 1450,
  });
  assert.deepEqual(resolveTransitionTiming(false, { skipIntroDelay: true }), {
    revealDelayMs: 0,
    dissolveStartMs: 920,
    totalMs: 1220,
  });
  assert.deepEqual(resolveTransitionTiming(true), {
    revealDelayMs: 0,
    dissolveStartMs: 220,
    totalMs: 420,
  });
  assert.deepEqual(resolveTransitionTiming(true, { skipIntroDelay: true }), {
    revealDelayMs: 0,
    dissolveStartMs: 220,
    totalMs: 420,
  });
});
