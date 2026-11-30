import { z } from 'zod';
import { notificationItemSchema, chatMessageSchema } from './schemas/dashboard.schema';

export type NotificationItem = z.infer<typeof notificationItemSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;

export type DashboardMode = 'analytics' | 'focus';
export type NotificationTab = 'all' | 'unread' | 'courses' | 'ai';

export interface SubAccountItem {
  id: string;
  fullName: string;
  email: string;
  initials: string;
  avatarGradient?: string;
  status: 'active' | 'expired';
}
