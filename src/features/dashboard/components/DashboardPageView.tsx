'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCurrentUser } from '@/features/auth';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import {
  useAgenda,
  useAttention,
  useDashboardClasses,
  useSessionsOn,
  useTeachingQueue,
} from '../hooks/useOverview';
import { availableViews, groupClasses, resolveView, sessionsForClasses, toLocalDate } from '../utils/overview';
import { DashboardHeader } from './DashboardHeader';
import { DashboardSidebar } from './DashboardSidebar';
import { TeacherCreateAnnouncementModal } from './TeacherCreateAnnouncementModal';
import { GradesCard, TodoCard } from './overview/AgendaCards';
import { AttentionCard } from './overview/AttentionCard';
import { Block } from './overview/Block';
import { MyClassesCard } from './overview/MyClassesCard';
import { NotificationsCard } from './overview/NotificationsCard';
import { TeachingQueueCard, UpcomingCard } from './overview/TeachingQueueCard';
import { TodayCard } from './overview/TodayCard';

const ACTION_CLASS =
  'rounded-full px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

interface DashboardPageViewProps {
  /** Study suggestions belong to another feature, so the route composes them in. */
  reviewSlot?: ReactNode;
}

export function DashboardPageView({ reviewSlot }: DashboardPageViewProps) {
  const t = useTranslations('dashboard.overview');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: user } = useCurrentUser();
  const [isCollapsed, setIsCollapsed] = useSidebarCollapsed();
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const userId = user?.id ? String(user.id) : undefined;
  const fullName = `${user?.lastName ?? ''} ${user?.firstName ?? ''}`.trim();
  const today = new Date();

  const classes = useDashboardClasses(userId);
  const groups = groupClasses(classes.data ?? []);
  const views = availableViews(groups);
  const view = resolveView(searchParams.get('view'), views);
  const isTeaching = view === 'teaching';

  const sessions = useSessionsOn(userId, toLocalDate(today));
  const hasLearning = groups.learning.length > 0 && !isTeaching;
  const agenda = useAgenda(userId, hasLearning);
  const queue = useTeachingQueue(userId, isTeaching);
  const attention = useAttention(userId, isTeaching);
  const agendaState = {
    agenda: agenda.data,
    isLoading: agenda.isPending,
    isError: agenda.isError,
    onRetry: () => void agenda.refetch(),
  };
  const queueState = {
    queue: queue.data,
    isLoading: queue.isPending,
    isError: queue.isError,
    onRetry: () => void queue.refetch(),
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardSidebar isFocus={false} isCollapsed={isCollapsed} onToggleCollapse={() => setIsCollapsed(!isCollapsed)} />
      <DashboardHeader
        isFocus={false}
        showFocusMode={false}
        showRoleSwitcher={false}
        isSidebarCollapsed={isCollapsed}
        onToggleMode={() => {}}
        userFullName={fullName}
      />
      <main className={`mx-auto max-w-7xl space-y-5 px-4 pb-16 pt-20 sm:px-8 ${isCollapsed ? 'lg:pl-24' : 'lg:pl-72'}`}>
        <header className="flex flex-wrap items-end justify-between gap-3 rounded-3xl bg-info p-6 text-info-foreground">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold">{t('greeting', { name: fullName })}</h1>
            <p className="text-sm">
              {new Intl.DateTimeFormat(locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(today)}
            </p>
          </div>
          {views.length > 1 && (
            <nav aria-label={t('viewsLabel')} className="inline-flex gap-1 rounded-full bg-surface p-1 text-foreground">
              {views.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-current={item === view ? 'page' : undefined}
                  onClick={() => router.replace(`${pathname}?view=${item}`, { scroll: false })}
                  className={`${ACTION_CLASS} ${item === view ? 'bg-primary text-primary-foreground' : ''}`}
                >
                  {t(item)}
                </button>
              ))}
            </nav>
          )}
        </header>

        {!classes.data || views.length === 0 ? (
          <Block
            id="dashboard-start"
            title={t('startTitle')}
            isLoading={classes.isPending}
            isError={classes.isError}
            onRetry={() => void classes.refetch()}
          >
            <p className="text-sm text-muted-foreground">{t('noClasses')}</p>
            <div className="flex flex-wrap gap-3">
              <Link className={`${ACTION_CLASS} bg-primary text-primary-foreground`} href="/classes">
                {t('joinClass')}
              </Link>
              <Link className={`${ACTION_CLASS} bg-background`} href="/classes/create">
                {t('createClass')}
              </Link>
            </div>
          </Block>
        ) : (
          <>
            {isTeaching && (
              <div className="flex flex-wrap items-center gap-3">
                <Link className={`${ACTION_CLASS} bg-primary text-primary-foreground`} href="/assignments">
                  {t('manageAssessments')}
                </Link>
                <button type="button" className={`${ACTION_CLASS} bg-surface`} onClick={() => setIsAnnouncementOpen(true)}>
                  {t('createAnnouncement')}
                </button>
                <span role="status" className="text-sm">
                  {notice}
                </span>
              </div>
            )}
            <div className="grid items-start gap-5 lg:grid-cols-12">
              <div className="min-w-0 space-y-5 lg:col-span-8">
                {isTeaching ? (
                  <>
                    <TeachingQueueCard {...queueState} />
                    <AttentionCard
                      attention={attention.data}
                      isLoading={attention.isPending}
                      isError={attention.isError}
                      onRetry={() => void attention.refetch()}
                    />
                    <UpcomingCard {...queueState} />
                  </>
                ) : (
                  <>
                    <TodoCard {...agendaState} />
                    {reviewSlot}
                  </>
                )}
              </div>
              <div className="min-w-0 space-y-5 lg:col-span-4">
                <TodayCard
                  sessions={sessionsForClasses(sessions.data ?? [], groups[view])}
                  isTeaching={isTeaching}
                  isLoading={sessions.isPending}
                  isError={sessions.isError}
                  onRetry={() => void sessions.refetch()}
                />
                {!isTeaching && <GradesCard {...agendaState} />}
                <NotificationsCard userId={userId} />
              </div>
            </div>
            <MyClassesCard classes={groups[view]} isTeaching={isTeaching} />
          </>
        )}
      </main>
      <TeacherCreateAnnouncementModal
        isOpen={isAnnouncementOpen}
        onClose={() => setIsAnnouncementOpen(false)}
        onSuccess={setNotice}
      />
    </div>
  );
}
