import type { DashboardClass, TodaySession } from '../schemas/overview.schema';

export type DashboardView = 'learning' | 'teaching';

export interface ClassGroups {
  learning: DashboardClass[];
  teaching: DashboardClass[];
}

/** Roles are per class. A missing role means the caller is a student of that class. */
export function groupClasses(classes: DashboardClass[]): ClassGroups {
  const groups: ClassGroups = { learning: [], teaching: [] };
  for (const item of classes) {
    if (item.status?.toUpperCase() === 'ARCHIVED') continue;
    const isStudent = (item.teachingRole ?? 'STUDENT').toUpperCase() === 'STUDENT';
    (isStudent ? groups.learning : groups.teaching).push(item);
  }
  return groups;
}

export function availableViews(groups: ClassGroups): DashboardView[] {
  const views: DashboardView[] = [];
  if (groups.learning.length > 0) views.push('learning');
  if (groups.teaching.length > 0) views.push('teaching');
  return views;
}

export function resolveView(requested: string | null, views: DashboardView[]): DashboardView {
  return views.find((view) => view === requested) ?? views[0] ?? 'learning';
}

/** Local calendar date as yyyy-MM-dd; toISOString would shift the day by the UTC offset. */
export function toLocalDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function sessionsForClasses(sessions: TodaySession[], classes: DashboardClass[]): TodaySession[] {
  const ids = new Set(classes.map((item) => item.id));
  const startOf = (item: TodaySession) => item.startTime ?? String(item.startShift ?? 99).padStart(2, '0');
  return sessions.filter((item) => ids.has(item.classId)).sort((a, b) => startOf(a).localeCompare(startOf(b)));
}

export function classTitle(item: DashboardClass): string {
  return item.title || item.name || item.id;
}

/** Only in-app paths are followed from notification payloads. */
export function internalPath(url: string | null | undefined): string | null {
  return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/\\') ? url : null;
}

export function activityHref(item: { classId: string; deliveryId: string; courseId: string; type: string }): string {
  const classId = encodeURIComponent(item.classId);
  const id = encodeURIComponent(item.deliveryId);
  if (item.type === 'ASSIGNMENT') return `/classes/${classId}/assignments/${id}`;
  const query = new URLSearchParams({ type: item.type.toLowerCase(), courseId: item.courseId });
  return `/classes/${classId}/assessments/${id}/play?${query}`;
}

export function formatDateTime(value: string | null | undefined, locale: string): string {
  if (!value) return '';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}
