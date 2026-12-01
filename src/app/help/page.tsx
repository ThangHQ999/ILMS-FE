'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { SiteHelpChat } from '@/components/shared/SiteHelp';
import { useCurrentUser } from '@/features/auth';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';

export default function HelpPage() {
  const t = useTranslations('common.siteHelp');
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();
  const [isCollapsed, setIsCollapsed] = useSidebarCollapsed();
  const [isFocus, setIsFocus] = useState(false);

  useEffect(() => {
    if (!isLoading && (isError || !user)) router.replace('/login');
  }, [isLoading, isError, user, router]);

  const userFullName = [user?.lastName, user?.firstName].filter(Boolean).join(' ');

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <DashboardSidebar isFocus={isFocus} isCollapsed={isCollapsed} onToggleCollapse={() => setIsCollapsed(!isCollapsed)} />
      <DashboardHeader
        isFocus={isFocus}
        showFocusMode={false}
        isSidebarCollapsed={isCollapsed}
        onToggleMode={() => setIsFocus((value) => !value)}
        userFullName={userFullName}
        title={t('title')}
      />
      <main className={`flex h-dvh flex-col px-4 pb-6 pt-24 sm:px-8 ${isCollapsed ? 'md:pl-24' : 'md:pl-72'}`}>
        <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
          </div>
          {user ? <SiteHelpChat userId={String(user.id)} /> : <div className="flex-1 animate-pulse rounded-3xl bg-surface" />}
        </div>
      </main>
    </div>
  );
}
