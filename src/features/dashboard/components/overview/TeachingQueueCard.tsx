'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { TeachingQueue } from '../../schemas/overview.schema';
import { activityHref, formatDateTime } from '../../utils/overview';
import { Block, LINK_CLASS, type BlockState } from './Block';

interface Row {
  key: string;
  label: string;
  detail: string;
  href: string;
}

function Rows({ rows, action }: { rows: Row[]; action: string }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.key} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background p-4">
          <div className="min-w-0">
            <p className="break-words font-medium">{row.label}</p>
            <p className="break-words text-xs text-muted-foreground">{row.detail}</p>
          </div>
          <Link className={`${LINK_CLASS} text-sm`} href={row.href}>
            {action}
          </Link>
        </li>
      ))}
    </ul>
  );
}

interface QueueProps extends BlockState {
  queue: TeachingQueue | undefined;
}

export function TeachingQueueCard({ queue, ...state }: QueueProps) {
  const t = useTranslations('dashboard.overview');
  const locale = useLocale();
  const rows: Row[] = [
    ...(queue?.toGrade ?? []).map((item) => ({
      key: `grade-${item.deliveryId}`,
      label: `${item.title} · ${t('ungraded', { count: item.count })}`,
      detail: `${item.className} · ${t('oldest', { date: formatDateTime(item.oldestSubmittedAt, locale) })}`,
      href: activityHref({ ...item, type: 'ASSIGNMENT' }),
    })),
    ...(queue?.toRelease ?? []).map((item) => ({
      key: `release-${item.deliveryId}`,
      label: `${item.title} · ${t('toRelease')}`,
      detail: item.className,
      href: `/classes/${item.classId}`,
    })),
    ...(queue?.joinRequests ?? []).map((item) => ({
      key: `join-${item.classId}`,
      label: t('requests', { count: item.count }),
      detail: item.className,
      href: `/classes/${item.classId}`,
    })),
  ];

  return (
    <Block {...state} id="dashboard-queue" title={t('queueTitle')} emptyText={rows.length === 0 ? t('queueEmpty') : null}>
      <Rows rows={rows} action={t('handle')} />
    </Block>
  );
}

export function UpcomingCard({ queue, ...state }: QueueProps) {
  const t = useTranslations('dashboard.overview');
  const locale = useLocale();
  const rows: Row[] = (queue?.upcoming ?? []).map((item) => ({
    key: item.deliveryId,
    label: item.title,
    detail: `${item.className} · ${t('dueAt', { date: formatDateTime(item.dueAt, locale) })} · ${t('submitted', {
      done: item.submittedCount,
      total: item.studentCount,
    })}`,
    href: `/classes/${item.classId}`,
  }));

  return (
    <Block {...state} id="dashboard-upcoming" title={t('upcomingTitle')} emptyText={rows.length === 0 ? t('upcomingEmpty') : null}>
      <Rows rows={rows} action={t('open')} />
    </Block>
  );
}
