/** A refused or unreachable request must reach the caller; no call may report success on its own. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { api } from '@/lib/axios';
import { ApiError } from '@/types/common';
import {
  changeUserPassword,
  getUserProfile,
  updateNotificationSettings,
  updatePrivacySettings,
  updateUserProfile,
  uploadUserAvatar,
} from '../services/settings.service';
import { getStorageBreakdown, getStorageFiles, getStorageSummary } from '../services/storage.service';

const refuse = () => Promise.reject(new ApiError('Mật khẩu hiện tại không đúng', 400));
const original = { get: api.get, put: api.put, post: api.post, patch: api.patch };

function stub(handler: (method: string, url: string, body?: unknown) => Promise<unknown>) {
  for (const method of ['get', 'put', 'post', 'patch'] as const) {
    api[method] = ((url: string, body?: unknown) => handler(method, url, body)) as never;
  }
}

test.afterEach(() => Object.assign(api, original));

test('failures are thrown, not replaced by sample data or a success message', async () => {
  stub(refuse);
  const password = { currentPassword: 'wrong-value', newPassword: 'next-value-1', confirmPassword: 'next-value-1' };
  const calls = [
    () => changeUserPassword(password),
    () => getUserProfile(),
    () => updateUserProfile({ displayName: 'A' } as never),
    () => uploadUserAvatar(new File(['x'], 'a.png')),
    () => updateNotificationSettings({} as never),
    () => updatePrivacySettings({ searchableByEmail: false }),
    () => getStorageSummary(),
    () => getStorageBreakdown(),
    () => getStorageFiles(),
  ];
  for (const call of calls) await assert.rejects(call);
});

test('a successful password change is one request, even though the response has no data', async () => {
  const sent: string[] = [];
  stub((method, url) => {
    sent.push(`${method} ${url}`);
    return Promise.resolve({ data: { data: null } });
  });
  await changeUserPassword({ currentPassword: 'a', newPassword: 'b', confirmPassword: 'b' });
  assert.deepEqual(sent, ['put /users/password']);
});

test('saving one privacy choice keeps the other one', async () => {
  let saved: unknown;
  stub((method, _url, body) => {
    if (method === 'patch') saved = body;
    return Promise.resolve({
      data: { data: { privacySettings: { scoreVisibility: 'private', searchableByEmail: true } } },
    });
  });
  await updatePrivacySettings({ searchableByEmail: false });
  assert.deepEqual(saved, { privacySettings: { scoreVisibility: 'private', searchableByEmail: false } });
});
