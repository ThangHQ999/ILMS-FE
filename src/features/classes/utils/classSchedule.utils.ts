import type { ScheduleDayOfWeek } from '../schemas/class.schema';

export const SCHEDULE_DAY_OF_WEEK_OPTIONS: ReadonlyArray<{
  value: ScheduleDayOfWeek;
  jsDay: number;
}> = [
  { value: 'MONDAY', jsDay: 1 },
  { value: 'TUESDAY', jsDay: 2 },
  { value: 'WEDNESDAY', jsDay: 3 },
  { value: 'THURSDAY', jsDay: 4 },
  { value: 'FRIDAY', jsDay: 5 },
  { value: 'SATURDAY', jsDay: 6 },
  { value: 'SUNDAY', jsDay: 0 },
];

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function extractDateInputValue(value?: string | null): string {
  if (!value) return '';
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

export function countScheduledSessions(
  startStr?: string | null,
  endStr?: string | null,
  rows?: ReadonlyArray<{ dayOfWeek: ScheduleDayOfWeek }>
): number {
  if (!startStr || !endStr || !rows || rows.length === 0) return 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startStr) || !/^\d{4}-\d{2}-\d{2}$/.test(endStr)) {
    return 0;
  }

  const start = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return 0;
  }

  let total = 0;
  for (const row of rows) {
    const dayMeta = SCHEDULE_DAY_OF_WEEK_OPTIONS.find((d) => d.value === row.dayOfWeek);
    if (!dayMeta) continue;
    const cursor = new Date(start);
    let rowCount = 0;
    while (cursor <= end && rowCount <= 105) {
      if (cursor.getDay() === dayMeta.jsDay) {
        rowCount += 1;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    total += rowCount;
  }
  return total;
}

export function findDefaultZoomRoomId(
  rooms: ReadonlyArray<{ id: string; name: string; type?: string | null }>
): string | undefined {
  const zoomRoom = rooms.find((room) => {
    const text = `${room.name ?? ''} ${room.type ?? ''}`.toLowerCase();
    return text.includes('zoom');
  });
  return zoomRoom?.id;
}
