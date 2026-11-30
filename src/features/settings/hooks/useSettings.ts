'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authKeys } from '@/features/auth';
import {
  getUserProfile,
  updateUserProfile,
  uploadUserAvatar,
  getUserPreferences,
  updateUserPreferences,
  patchUserPreferences,
  getNotificationSettings,
  updateNotificationSettings,
  getSecuritySettings,
  updatePrivacySettings,
} from '../services/settings.service';
import {
  UpdateProfileInput,
  UserPreferencesDto,
  NotificationSettingsDto,
  SecuritySettingsDto,
} from '../types';

export const settingsKeys = {
  all: ['settings'] as const,
  profile: () => [...settingsKeys.all, 'profile'] as const,
  preferences: () => [...settingsKeys.all, 'preferences'] as const,
  notifications: () => [...settingsKeys.all, 'notifications'] as const,
  security: () => [...settingsKeys.all, 'security'] as const,
};

const showError = (error: Error) => {
  toast.error(error.message);
};

export function useProfile() {
  return useQuery({
    queryKey: settingsKeys.profile(),
    queryFn: getUserProfile,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}

export function useUpdateProfile(onSuccessToast?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    onError: showError,
    mutationFn: (input: UpdateProfileInput) => updateUserProfile(input),
    onSuccess: (data) => {
      queryClient.setQueryData(settingsKeys.profile(), data);
      queryClient.invalidateQueries({ queryKey: authKeys.me() });
      onSuccessToast?.();
    },
  });
}

export function useUploadAvatar(options?: {
  onSuccess?: (avatarUrl: string) => void;
  onError?: (err: unknown) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadUserAvatar(file),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.profile() });
      queryClient.invalidateQueries({ queryKey: authKeys.me() });
      options?.onSuccess?.(data.avatarUrl);
    },
    onError: (err) => {
      if (options?.onError) options.onError(err);
      else showError(err);
    },
  });
}

export function usePreferences(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: settingsKeys.preferences(),
    queryFn: getUserPreferences,
    enabled: options?.enabled ?? true,
    initialData: () => {
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem('ilms_user_preferences');
          if (cached) {
            return JSON.parse(cached) as UserPreferencesDto;
          }
        } catch {
          return undefined;
        }
      }
      return undefined;
    },
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export function useUpdatePreferences(onSuccessToast?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    onError: showError,
    mutationFn: (input: Partial<UserPreferencesDto>) => updateUserPreferences(input),
    onSuccess: (data) => {
      queryClient.setQueryData(settingsKeys.preferences(), data);
      onSuccessToast?.();
    },
  });
}

export function usePatchPreferences(onSuccessToast?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    onError: showError,
    mutationFn: (input: Partial<UserPreferencesDto>) => patchUserPreferences(input),
    onSuccess: (data) => {
      queryClient.setQueryData(settingsKeys.preferences(), data);
      onSuccessToast?.();
    },
  });
}

export function useNotificationSettings() {
  return useQuery({
    queryKey: settingsKeys.notifications(),
    queryFn: getNotificationSettings,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}

export function useUpdateNotificationSettings(onSuccessToast?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    onError: showError,
    mutationFn: (input: NotificationSettingsDto) =>
      updateNotificationSettings(input),
    onSuccess: (data) => {
      queryClient.setQueryData(settingsKeys.notifications(), data);
      onSuccessToast?.();
    },
  });
}

export function useSecuritySettings() {
  return useQuery({
    queryKey: settingsKeys.security(),
    queryFn: getSecuritySettings,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}

export function useUpdatePrivacy(onSuccessToast?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    onError: showError,
    mutationFn: (privacy: Partial<SecuritySettingsDto['privacy']>) =>
      updatePrivacySettings(privacy),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.security() });
      onSuccessToast?.();
    },
  });
}
