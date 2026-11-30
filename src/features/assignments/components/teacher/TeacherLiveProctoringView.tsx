'use client';

import React, { useEffect, useState } from 'react';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { useProctoringBoard } from '../../hooks/useProctoringBoard';
import { ProctoringBoard } from './ProctoringBoard';

interface TeacherLiveProctoringViewProps {
  userFullName?: string;
}

export function TeacherLiveProctoringView({ userFullName = '' }: TeacherLiveProctoringViewProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useSidebarCollapsed();
  const [isFocusMode, setIsFocusMode] = useState(false);
  const board = useProctoringBoard();
  // Keeps the remaining time moving between refreshes.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#F6FAFE] dark:bg-[#131314] flex flex-col font-sans antialiased transition-colors">
      <DashboardSidebar
        isFocus={isFocusMode}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        workspaceMode="faculty"
      />
      <DashboardHeader
        isFocus={isFocusMode}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleMode={() => setIsFocusMode(!isFocusMode)}
        userFullName={userFullName}
        workspaceMode="faculty"
      />
      <div className={`flex-1 transition-all duration-300 ${isSidebarCollapsed ? 'pl-20' : 'pl-0 lg:pl-72'}`}>
        <main className="w-full pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-[1280px] mx-auto">
          <ProctoringBoard {...board} now={now} />
        </main>
      </div>
    </div>
  );
}
