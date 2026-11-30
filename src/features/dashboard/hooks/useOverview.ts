'use client';

import { useQuery } from '@tanstack/react-query';
import { getNotifications } from '@/features/notifications';
import { dashboardKeys } from '../constants';
import {
  getAgenda,
  getAttention,
  getDashboardClasses,
  getSessionsOn,
  getTeachingQueue,
} from '../services/overview.service';

export function useDashboardClasses(userId: string | undefined) {
  return useQuery({
    queryKey: dashboardKeys.classes(userId),
    queryFn: getDashboardClasses,
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}

export function useSessionsOn(userId: string | undefined, date: string) {
  return useQuery({
    queryKey: dashboardKeys.sessions(userId, date),
    queryFn: () => getSessionsOn(date),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}

export function useAgenda(userId: string | undefined, isEnabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.agenda(userId),
    queryFn: getAgenda,
    enabled: Boolean(userId) && isEnabled,
    staleTime: 60_000,
  });
}

export function useTeachingQueue(userId: string | undefined, isEnabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.teachingQueue(userId),
    queryFn: getTeachingQueue,
    enabled: Boolean(userId) && isEnabled,
    staleTime: 60_000,
  });
}

// The server replays class evidence for this, so it is cached longer than the other blocks.
export function useAttention(userId: string | undefined, isEnabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.attention(userId),
    queryFn: getAttention,
    enabled: Boolean(userId) && isEnabled,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useLatestNotifications(userId: string | undefined) {
  return useQuery({
    queryKey: dashboardKeys.latestNotifications(userId),
    queryFn: () => getNotifications({ page: 0, size: 5 }),
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
}
