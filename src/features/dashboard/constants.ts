export const DASHBOARD_STORAGE_KEY = 'ilms_layout_mode';

export const DASHBOARD_ENDPOINTS = {
  NOTIFICATIONS: '/notifications',
  NOTIFICATIONS_READ_ALL: '/notifications/read-all',
  NOTIFICATION_READ: (id: string) => `/notifications/${id}/read`,
  AI_CHAT: '/ai/coach/chat',
} as const;

export const dashboardKeys = {
  all: ['dashboard'] as const,
  classes: (userId?: string) => [...dashboardKeys.all, 'classes', userId] as const,
  sessions: (userId: string | undefined, date: string) =>
    [...dashboardKeys.all, 'sessions', userId, date] as const,
  agenda: (userId?: string) => [...dashboardKeys.all, 'agenda', userId] as const,
  teachingQueue: (userId?: string) => [...dashboardKeys.all, 'teachingQueue', userId] as const,
  attention: (userId?: string) => [...dashboardKeys.all, 'attention', userId] as const,
  latestNotifications: (userId?: string) => [...dashboardKeys.all, 'notifications', userId] as const,
};
