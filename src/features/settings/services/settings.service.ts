/**
 * Account settings. Every call reports its failure to the caller: nothing here substitutes sample data
 * or claims that a change was saved when it was not.
 */
import { api } from '@/lib/axios';
import { ApiResponse } from '@/types/common';
import {
  UserProfileDto,
  UserPreferencesDto,
  NotificationSettingsDto,
  SecuritySettingsDto,
  UpdateProfileInput,
  ChangePasswordInput,
} from '../types';

function toProfile(profile: UserProfileDto): UserProfileDto {
  return {
    ...profile,
    birthDate: profile.birthDate ?? '',
    socialAccounts: profile.socialAccounts ?? {},
  };
}

export async function getUserProfile(): Promise<UserProfileDto> {
  const { data } = await api.get<ApiResponse<UserProfileDto>>('/users/profile');
  return toProfile(data.data);
}

export async function updateUserProfile(input: UpdateProfileInput): Promise<UserProfileDto> {
  const { data } = await api.put<ApiResponse<UserProfileDto>>('/users/profile', {
    ...input,
    birthDate: input.birthDate || null,
  });
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('ilms_user');
      if (stored) {
        localStorage.setItem('ilms_user', JSON.stringify({ ...JSON.parse(stored), ...data.data }));
      }
    } catch {
      // The cached copy is a convenience only.
    }
  }
  return toProfile(data.data);
}

export async function uploadUserAvatar(file: File): Promise<{ avatarUrl: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post<ApiResponse<{ avatarUrl: string }>>('/users/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000,
  });
  if (!data.data?.avatarUrl) throw new Error('Avatar upload was not confirmed');
  return { avatarUrl: data.data.avatarUrl };
}

/** The response carries no data on success, so only an error status means failure. */
export async function changeUserPassword(input: ChangePasswordInput): Promise<void> {
  await api.put('/users/password', input);
}

const PREFERENCES_CACHE_KEY = 'ilms_user_preferences';

function saveCachedPreferences(prefs: UserPreferencesDto): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFERENCES_CACHE_KEY, JSON.stringify(prefs));
    if (prefs.language) {
      localStorage.setItem('ilms_language', prefs.language);
    }
  } catch {
    // ignore storage errors
  }
}

export async function getUserPreferences(): Promise<UserPreferencesDto> {
  const { data } = await api.get<ApiResponse<UserPreferencesDto>>('/user/preferences');
  saveCachedPreferences(data.data);
  return data.data;
}

export async function patchUserPreferences(input: Partial<UserPreferencesDto>): Promise<UserPreferencesDto> {
  // The language is applied to this browser even when the account cannot be updated.
  if (input.language && typeof window !== 'undefined') {
    try {
      localStorage.setItem('ilms_language', input.language);
    } catch {
      // ignore storage errors
    }
  }
  const { data } = await api.patch<ApiResponse<UserPreferencesDto>>('/user/preferences', input);
  saveCachedPreferences(data.data);
  return data.data;
}

export const updateUserPreferences = patchUserPreferences;

export async function getNotificationSettings(): Promise<NotificationSettingsDto> {
  const { data } = await api.get<ApiResponse<NotificationSettingsDto>>('/user/preferences/notifications');
  return data.data;
}

export async function updateNotificationSettings(
  input: NotificationSettingsDto
): Promise<NotificationSettingsDto> {
  const { data } = await api.put<ApiResponse<NotificationSettingsDto>>('/user/preferences/notifications', input);
  return data.data;
}

/** Privacy choices live in the user preferences. */
export async function getSecuritySettings(): Promise<SecuritySettingsDto> {
  const { data } = await api.get<ApiResponse<UserPreferencesDto>>('/user/preferences');
  const privacy = data.data.privacySettings;
  return {
    privacy: {
      scoreVisibility: privacy?.scoreVisibility ?? 'classmates_only',
      searchableByEmail: privacy?.searchableByEmail ?? true,
    },
  };
}

export async function updatePrivacySettings(
  change: Partial<SecuritySettingsDto['privacy']>
): Promise<SecuritySettingsDto['privacy']> {
  // The stored object is replaced as a whole, so the unchanged choice is sent along.
  const privacy = { ...(await getSecuritySettings()).privacy, ...change };
  await api.patch('/user/preferences', { privacySettings: privacy });
  return privacy;
}
