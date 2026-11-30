import { z } from 'zod';

export const notificationItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  timeAgo: z.string(),
  isRead: z.boolean(),
  category: z.enum(['all', 'ai', 'quiz', 'plo', 'announcement', 'system']),
  icon: z.string(),
  colorType: z.enum(['secondary', 'amber', 'emerald', 'neutral']),
  actionText: z.string().optional(),
  actionUrl: z.string().optional(),
});

export const chatMessageSchema = z.object({
  id: z.string(),
  sender: z.enum(['user', 'ai']),
  senderName: z.string(),
  content: z.string(),
  timestamp: z.string(),
  feedback_rating: z.enum(['LIKE', 'DISLIKE']).nullable().optional(),
  attachment: z
    .object({
      title: z.string(),
      subtitle: z.string(),
      icon: z.string(),
      actionText: z.string(),
      link: z.string().optional(),
    })
    .optional(),
});
