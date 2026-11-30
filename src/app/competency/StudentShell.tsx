'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';

interface StudentShellProps {
  children: (user: { id: string; fullName: string }) => React.ReactNode;
}

/** Route-level composition: sign-in guard and app chrome around a mastery screen. */
export function StudentShell({ children }: StudentShellProps) {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();
  const [isCollapsed, setIsCollapsed] = useSidebarCollapsed();

  useEffect(() => {
    if (!isLoading && (isError || !user)) router.replace('/login');
  }, [isLoading, isError, user, router]);

  const fullName = `${user?.lastName ?? ''} ${user?.firstName ?? ''}`.trim();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardSidebar
        isFocus={false}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
      />
      <DashboardHeader
        isFocus={false}
        showFocusMode={false}
        showRoleSwitcher={false}
        isSidebarCollapsed={isCollapsed}
        onToggleMode={() => {}}
        userFullName={fullName}
      />
      <main className={`mx-auto max-w-7xl px-4 pb-16 pt-20 sm:px-8 ${isCollapsed ? 'lg:pl-24' : 'lg:pl-72'}`}>
        {user ? (
          children({ id: String(user.id), fullName })
        ) : (
          <div className="h-64 animate-pulse rounded-3xl bg-surface" />
        )}
      </main>
    </div>
  );
}
