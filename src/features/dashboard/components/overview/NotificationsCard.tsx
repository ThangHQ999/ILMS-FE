'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useLatestNotifications } from '../../hooks/useOverview';
import { internalPath } from '../../utils/overview';
import { Block } from './Block';

export function NotificationsCard({ userId }: { userId: string | undefined }) {
  const t = useTranslations('dashboard.overview');
  const query = useLatestNotifications(userId);
  const items = query.data?.items ?? [];

  return (
    <Block
      id="dashboard-news"
      title={t('newsTitle')}
      isLoading={query.isPending}
      isError={query.isError}
      onRetry={() => void query.refetch()}
      emptyText={items.length === 0 ? t('newsEmpty') : null}
    >
      <ul className="space-y-2">
        {items.map((item) => {
          const href = internalPath(item.actionUrl);
          return (
            <li key={item.id} className="rounded-2xl bg-background p-3 text-sm">
              <p className={`break-words ${item.isRead ? '' : 'font-semibold'}`}>
                {href ? (
                  <Link className="rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href={href}>
                    {item.title}
                  </Link>
                ) : (
                  item.title
                )}
                {!item.isRead && <span className="ml-2 text-xs text-primary">{t('unread')}</span>}
              </p>
              <p className="text-xs text-muted-foreground">{item.timeAgo}</p>
            </li>
          );
        })}
      </ul>
    </Block>
  );
}
