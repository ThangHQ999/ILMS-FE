import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

const pageSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string().nullish(),
      title: z.string().nullish(),
      teachingRole: z.string().nullish(),
      status: z.string().nullish(),
    })
  ),
});

/** Active classes the user owns or teaches. */
export async function getTeachingClasses(): Promise<{ id: string; code: string; label: string }[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/classes', { params: { page: 0, size: 100 } });
  return pageSchema
    .parse(data.data)
    .items.filter((item) => item.teachingRole === 'OWNER' || item.teachingRole === 'TEACHER')
    .filter((item) => item.status?.toUpperCase() !== 'ARCHIVED')
    .map((item) => {
      const code = item.name || item.id;
      return { id: item.id, code, label: item.title && item.title !== code ? `${code} - ${item.title}` : code };
    });
}
