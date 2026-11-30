import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import {
  agendaSchema,
  attentionSchema,
  dashboardClassSchema,
  teachingQueueSchema,
  todaySessionSchema,
  type Agenda,
  type Attention,
  type DashboardClass,
  type TeachingQueue,
  type TodaySession,
} from '../schemas/overview.schema';

// Errors are deliberately not caught: a failed block must show an error, never made-up data.

function listOf(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  const page = z
    .object({ items: z.array(z.unknown()).optional(), content: z.array(z.unknown()).optional() })
    .parse(raw);
  const list = page.items ?? page.content;
  if (!list) throw new Error('Unexpected list response');
  return list;
}

export async function getDashboardClasses(): Promise<DashboardClass[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/classes', { params: { page: 0, size: 100 } });
  return z.array(dashboardClassSchema).parse(listOf(data.data));
}

export async function getSessionsOn(date: string): Promise<TodaySession[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/users/me/timetable', {
    params: { startDate: date, endDate: date },
  });
  return z.array(todaySessionSchema).parse(data.data);
}

export async function getAgenda(): Promise<Agenda> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/agenda');
  return agendaSchema.parse(data.data);
}

export async function getTeachingQueue(): Promise<TeachingQueue> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/teaching/queue');
  return teachingQueueSchema.parse(data.data);
}

export async function getAttention(): Promise<Attention> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/teaching/attention');
  return attentionSchema.parse(data.data);
}
