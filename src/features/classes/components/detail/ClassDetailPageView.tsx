'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useConfirm } from '@/components/shared';
import { ApiError } from '@/types/common';
import { useCurrentUser } from '@/features/auth';
import { ClassworkWorkspace } from '@/features/assignments';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { useClassDetail } from '../../hooks/useClassDetail';
import { normalizeClassApiId } from '../../services/class.service';
import type { ClassCourse, ClassMember } from '../../schemas/class-detail.schema';
import { ClassDetailBanner } from './ClassDetailBanner';
import { ClassSubjectsTab } from './ClassSubjectsTab';
import { ClassGradebookTab } from './ClassGradebookTab';
import { ClassAnnouncementsTab } from './ClassAnnouncementsTab';
import { ClassMembersTab } from './ClassMembersTab';
import { ClassSettingsTab } from './ClassSettingsTab';
import { ClassStreamTab } from './ClassStreamTab';
import { ClassAnalyticsSettingsTab } from './ClassAnalyticsSettingsTab';
import { ClassSessionsTab } from './ClassSessionsTab';
import {
  RemoveSubjectModal,
  ArchiveModal,
  AddSubjectModal,
  InviteMemberModal,
  CreateAnnouncementModal,
} from './ClassDetailModals';
import { CreateSubjectModal } from './CreateSubjectModal';
import { useQueryClient } from '@tanstack/react-query';
import {
  CreateSessionModal,
  useRooms,
  useCreateLessonSession,
} from '@/features/lesson-sessions';
import { toast } from '@/components/ui/sonner';
import { getUserFriendlyErrorMessage } from '@/lib/error-utils';
import { AssignCourseTeacherModal } from './AssignCourseTeacherModal';

const ClassMaterialsTab = dynamic(() => import('./ClassMaterialsTab').then(module => module.ClassMaterialsTab));

const VALID_CLASS_TABS = new Set([
  'stream',
  'sessions',
  'subjects',
  'materials',
  'assignments',
  'gradebook',
  'people',
  'settings',
  'announcements',
  'members',
  'overview',
  'mastery',
]);

/** Data the class page hands to the knowledge map, which another feature renders. */
export interface ClassMasteryTabContext {
  classId: string;
  courses: Array<{ id: string; name: string; code: string }>;
  isCoursesLoading: boolean;
  isArchived: boolean;
}

interface ClassDetailPageViewProps {
  classId: string;
  userFullName?: string;
  /** Composed at route level because features must not import each other. */
  renderMasteryTab?: (context: ClassMasteryTabContext) => React.ReactNode;
}

export function ClassDetailPageView({
  classId,
  userFullName = '',
  renderMasteryTab,
}: ClassDetailPageViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('classes.detail');
  const tPage = useTranslations('classes.detail.page');
  const tBanner = useTranslations('classes.detail.banner');
  const tModals = useTranslations('classes.detail.modals');
  const apiClassId = normalizeClassApiId(classId);
  const queryClient = useQueryClient();
  const confirm = useConfirm();

  // Current authenticated user from API
  const { data: currentUser } = useCurrentUser();

  // Shell Layout State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useSidebarCollapsed();
  const [isFocusMode, setIsFocusMode] = useState(false);

  // Derive rawTab from URL (?tab=...) so F5/refresh preserves the current tab
  const rawTab = searchParams.get('tab');
  const currentTabForQuery =
    rawTab && VALID_CLASS_TABS.has(rawTab) ? rawTab : 'stream';

  const handleTabChange = useCallback(
    (nextTab: string) => {
      const safeTab = VALID_CLASS_TABS.has(nextTab) ? nextTab : 'stream';
      const params = new URLSearchParams(searchParams.toString());
      if (safeTab === 'stream') {
        params.delete('tab');
      } else {
        params.set('tab', safeTab);
      }
      const query = params.toString();
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    },
    [pathname, searchParams]
  );

  // Socratic AI Tutor popover state
  const [isAiPopoverOpen, setIsAiPopoverOpen] = useState(false);
  const [aiChatMessages, setAiChatMessages] = useState<
    Array<{ sender: 'ai' | 'user'; text: string }>
  >([
    {
      sender: 'ai',
      text: tPage('aiGreeting'),
    },
  ]);
  const [aiInputText, setAiInputText] = useState('');

  const handleAskAi = (question: string) => {
    setAiChatMessages((prev) => [
      ...prev,
      { sender: 'user', text: question },
      {
        sender: 'ai',
        text: question.includes('TCP')
          ? tPage('aiReplyHandshake')
          : tPage('aiReplyDijkstra'),
      },
    ]);
  };

  // Modals state
  const isUuid = useCallback((val?: string | null) => {
    return Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim()));
  }, []);

  const [removeTarget, setRemoveTarget] = useState<ClassCourse | null>(null);
  const [assignTeacherTarget, setAssignTeacherTarget] = useState<ClassCourse | null>(null);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);
  const [isCreateSubjectOpen, setIsCreateSubjectOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isCreateAnnouncementOpen, setIsCreateAnnouncementOpen] = useState(false);
  const [isCreateSessionOpen, setIsCreateSessionOpen] = useState(false);
  const [previewClassId, setPreviewClassId] = useState<string>();
  const loadMaterialsPreview = useCallback(() => setPreviewClassId(apiClassId), [apiClassId]);

  const { data: rooms = [] } = useRooms({ enabled: isCreateSessionOpen });
  const createSessionMutation = useCreateLessonSession(apiClassId);

  const showToast = useCallback((msg: string) => {
    const lower = msg.toLowerCase();
    const isError =
      lower.includes('lỗi') ||
      lower.includes('không thể') ||
      lower.includes('thất bại') ||
      lower.includes('error') ||
      lower.includes('unable') ||
      lower.includes('failed') ||
      lower.includes('cannot');
    if (isError) {
      toast.error(msg);
    } else {
      toast.success(msg);
    }
  }, []);

  const userRoleUpperPre = String(currentUser?.roleName || '').toUpperCase();
  const isLikelyStudent =
    !userRoleUpperPre.includes('TEACHER') &&
    !userRoleUpperPre.includes('FACULTY') &&
    !userRoleUpperPre.includes('INSTRUCTOR') &&
    !userRoleUpperPre.includes('ADMIN');

  // Data fetching hook
  const {
    data,
    overview,
    bannerStats,
    sessionsCount,
    assignmentsCount,
    availableCourses,
    isCoursesLoading,
    isLoading,
    isAnnouncementsLoading,
    announcementsError,
    refetchAnnouncements,
    materialsCount,
    isMaterialsPreviewLoading,
    isMaterialsPreviewError,
    isError,
    classError,
    refetch,
    assignCourseMutation,
    updateClassCourseMutation,
    removeCourseMutation,
    postAnnouncementMutation,
    pinAnnouncementMutation,
    deleteAnnouncementMutation,
    approveMemberMutation,
    rejectMemberMutation,
    removeMemberMutation,
    updateMemberRoleMutation,
    inviteTeacherMutation,
    updateClassMutation,
    leaveClassMutation,
  } = useClassDetail(
    apiClassId,
    currentTabForQuery,
    isLikelyStudent,
    {
      loadAssessmentLists: false,
      loadOverview: isUuid(apiClassId),
      loadMaterialsPreview: previewClassId === apiClassId,
      enabled: Boolean(currentUser),
    },
  );

  const classInfo = data?.classInfo;
  const courses = data?.courses || [];
  const announcements = data?.announcements || [];
  const members = data?.members || [];
  const materials = data?.materials || [];
  const announcementStatus = announcementsError instanceof ApiError ? announcementsError.httpStatus : undefined;
  const announcementErrorMessage = overview?.viewer.canReadAnnouncements === false ? t('announcementsForbidden')
    : announcementsError ? t(announcementStatus === 401 ? 'announcementsSignIn'
    : announcementStatus === 403 ? 'announcementsForbidden' : 'announcementsLoadError') : undefined;
  const classStatus = classError instanceof ApiError ? classError.httpStatus : undefined;
  const classErrorMessage = t(classStatus === 401 ? 'classOverviewSignIn' : classStatus === 403 ? 'classOverviewForbidden'
    : classStatus === 404 ? 'classOverviewNotFound' : 'classOverviewLoadError');

  // Compute resolvedClassInfo to completely prevent raw UUIDs from appearing as title/name
  const resolvedClassInfo = useMemo(() => {
    if (!classInfo) return undefined;

    // 1. Check if classInfo already has human-readable title & name
    let bestTitle = (!isUuid(classInfo.title) && classInfo.title) ? classInfo.title : '';
    let bestName = (!isUuid(classInfo.name) && classInfo.name) ? classInfo.name : '';

    // Fall back to courses for legacy class records.
    const courseMatch = courses.find((c) => c.name && !isUuid(c.name));
    const courseTitle = courseMatch?.name;
    const courseCode = courseMatch?.code;

    // 4. Find from cached query client
    let cachedTitle = '';
    let cachedName = '';
    try {
      const cached = queryClient.getQueriesData<{ items?: unknown[] }>({ queryKey: ['classes'] });
      for (const [, cacheVal] of cached) {
        if (cacheVal?.items && Array.isArray(cacheVal.items)) {
          const found = cacheVal.items.find(
            (item: unknown) => {
              const it = item as { id?: string | number; title?: string; name?: string };
              return String(it.id).toLowerCase() === apiClassId.toLowerCase();
            }
          );
          if (found) {
            const it = found as { title?: string; name?: string };
            if (it.title && !isUuid(it.title)) cachedTitle = it.title;
            if (it.name && !isUuid(it.name)) cachedName = it.name;
          }
        }
      }
    } catch {
      // ignore
    }

    // 5. Cascade fallback
    const finalTitle =
      bestTitle ||
      cachedTitle ||
      courseTitle ||
      (isUuid(apiClassId) ? tPage('defaultClassName') : apiClassId);

    const finalName =
      bestName ||
      cachedName ||
      courseCode ||
      (isUuid(apiClassId) ? tPage('defaultClassName') : apiClassId);

    const finalTeacher =
      classInfo.instructor?.fullName &&
      classInfo.instructor.fullName !== 'Giảng viên' &&
      classInfo.instructor.fullName.trim()
        ? classInfo.instructor.fullName
        : tBanner('unassignedInstructor');

    const finalKey =
      classInfo.classCode ||
      (!isUuid(classInfo.enrollmentKey) && classInfo.enrollmentKey)
        ? (classInfo.classCode || classInfo.enrollmentKey)
        : finalName;

    return {
      ...classInfo,
      title: finalTitle,
      name: finalName,
      enrollmentKey: finalKey,
      instructor: {
        ...classInfo.instructor,
        fullName: finalTeacher,
      },
    };
  }, [classInfo, apiClassId, courses, queryClient, isUuid]);

  // Determine user's real role in this class strictly from API data (currentUser + classInfo + members)
  const currentUserEmail = currentUser?.email?.toLowerCase().trim();
  const currentMemberRecord = currentUser
    ? members.find(
      (m) =>
        String(m.id) === String(currentUser.id) ||
        (currentUserEmail && m.email?.toLowerCase().trim() === currentUserEmail)
    )
    : undefined;

  const userRoleUpper = String(currentUser?.roleName || '').toUpperCase();
  const isSystemAdmin = userRoleUpper.includes('ADMIN');

  const isClassOwner = Boolean(
    isSystemAdmin ||
    classInfo?.teachingRole === 'OWNER' ||
    classInfo?.teachingRole === 'PRIMARY_INSTRUCTOR' ||
    (currentUser &&
      ((classInfo?.ownerId && String(classInfo.ownerId) === String(currentUser.id)) ||
        (classInfo?.instructor?.id &&
          String(classInfo.instructor.id) === String(currentUser.id)) ||
        (currentUserEmail &&
          classInfo?.instructor?.email?.toLowerCase().trim() === currentUserEmail) ||
        currentMemberRecord?.role === 'OWNER'))
  );

  const isClassTeacher = Boolean(
    isClassOwner ||
    classInfo?.teachingRole === 'TEACHER' ||
    classInfo?.teachingRole === 'TA' ||
    currentMemberRecord?.role === 'TEACHER' ||
    (currentMemberRecord?.role !== 'STUDENT' &&
      (userRoleUpper.includes('TEACHER') ||
        userRoleUpper.includes('FACULTY') ||
        userRoleUpper.includes('INSTRUCTOR')))
  );

  const effectiveRole: 'student' | 'teacher' | 'owner' = isClassOwner
    ? 'owner'
    : isClassTeacher
      ? 'teacher'
      : 'student';
  const canPostAnnouncements = overview?.viewer.canPostAnnouncements ?? (effectiveRole !== 'student');
  const canManageSessions = overview?.viewer.canManageSessions ?? (effectiveRole !== 'student');

  const isPendingMember = Boolean(
    !isClassOwner &&
    !isSystemAdmin &&
    (classInfo?.memberStatus === 'PENDING' || currentMemberRecord?.status === 'PENDING')
  );

  const handleLeaveClass = async () => {
    const ok = await confirm({
      title: tPage('leaveConfirmTitle'),
      message: tPage('leaveConfirmMessage', {
        name: resolvedClassInfo?.title || classInfo?.title || classInfo?.name || tPage('thisClass'),
      }),
      confirmText: tPage('leaveConfirmBtn'),
      cancelText: tModals('cancelBtn'),
      variant: 'danger',
    });
    if (!ok) return;
    leaveClassMutation.mutate(undefined, {
      onSuccess: () => {
        showToast(tPage('leaveSuccessToast'));
        router.push('/classes');
      },
      onError: () => {
        showToast(tPage('leaveErrorToast'));
      },
    });
  };

  const handleRemoveOrReject = (m: ClassMember) => {
    if (m.status === 'PENDING') {
      rejectMemberMutation.mutate(
        { userId: m.id },
        {
          onSuccess: () => showToast(tPage('rejectMemberToast', { name: m.name })),
          onError: () => showToast(tPage('rejectMemberErrorToast', { name: m.name })),
        }
      );
    } else {
      removeMemberMutation.mutate(m.id, {
        onSuccess: () => showToast(tPage('removeMemberToast', { name: m.name })),
        onError: () => showToast(tPage('removeMemberErrorToast', { name: m.name })),
      });
    }
  };

  const isStaffOnlyTab = rawTab === 'settings' || rawTab === 'mastery';

  const activeTab =
    rawTab && VALID_CLASS_TABS.has(rawTab)
      ? !isLoading && effectiveRole === 'student' && isStaffOnlyTab
        ? 'stream'
        : rawTab
      : 'stream';

  // If a student opens a staff-only tab by URL (after data finished loading), clean up URL
  useEffect(() => {
    if (!isLoading && effectiveRole === 'student' && isStaffOnlyTab) {
      handleTabChange('stream');
    }
  }, [isLoading, effectiveRole, isStaffOnlyTab, handleTabChange]);

  const handleCopyCode = () => {
    const code = classInfo?.classCode || classInfo?.enrollmentKey || classInfo?.name || classId;
    navigator.clipboard.writeText(code).catch(() => { });
    showToast(tPage('copyCodeToast', { code }));
  };

  const handleRemoveSubjectConfirm = (course: ClassCourse) => {
    removeCourseMutation.mutate(course.id, {
      onSuccess: () => {
        setRemoveTarget(null);
        showToast(tPage('removeSubjectToast', { name: course.name, code: course.code }));
      },
      onError: () => {
        setRemoveTarget(null);
        showToast(tPage('removeSubjectCodeToast', { code: course.code }));
      },
    });
  };

  const handleAddSubjectsConfirm = (codes: string[], teacherId?: string) => {
    setIsAddSubjectOpen(false);
    codes.forEach((c) =>
      assignCourseMutation.mutate({
        courseId: c,
        ...(teacherId ? { teacherId } : {}),
      })
    );
    showToast(tPage('addSubjectsToast', { count: codes.length }));
  };

  const handleArchiveConfirm = () => {
    setIsArchiveOpen(false);
    showToast(tPage('archiveSuccessToast'));
    setTimeout(() => {
      router.push('/classes');
    }, 1500);
  };

  const handleApproveMember = (m: ClassMember) => {
    approveMemberMutation.mutate(m.id, {
      onSuccess: () => {
        showToast(tPage('approveMemberToast', { name: m.name }));
      },
    });
  };

  const handleSaveClassInfo = (updates: { title: string; description: string }) => {
    updateClassMutation.mutate(
      { title: updates.title, description: updates.description },
      {
        onSuccess: () => {
          showToast(tPage('saveClassInfoToast'));
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19] text-gray-900 dark:text-[#E3E3E3] flex flex-col font-sans antialiased selection:bg-[#D3E3FD] selection:text-[#041E49] dark:selection:bg-[#0842A0] dark:selection:text-white">
      {/* 1. App Shell Sidebar */}
      <DashboardSidebar
        isFocus={isFocusMode}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* 2. Top Header with Breadcrumbs & Role Simulator */}
      <DashboardHeader
        isFocus={isFocusMode}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleMode={() => setIsFocusMode(!isFocusMode)}
        userFullName={userFullName}
      />

      {/* 3. Main Workspace Area */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${isFocusMode
            ? 'pl-20'
            : isSidebarCollapsed
              ? 'md:pl-20'
              : 'md:pl-72'
          }`}
      >
        <main className="flex-1 pt-20 pb-16 px-4 sm:px-8 max-w-7xl w-full mx-auto">
          {/* Breadcrumbs & Role Switcher Sub-header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 min-w-0">
              <Link
                href="/classes"
                className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-slate-400">
                  arrow_back
                </span>
                <span>{t('backToClasses')}</span>
              </Link>
              <span className="text-slate-300 dark:text-slate-700">/</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {resolvedClassInfo?.title || classInfo?.title || classInfo?.name || tPage('loadingClassTitle')}
              </span>
            </div>
          </div>

          {/* Loading / Error States */}
          {isLoading ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-48 rounded-3xl bg-[#E1E5EA] dark:bg-[#282A2C]" />
              <div className="h-64 rounded-3xl bg-[#E1E5EA] dark:bg-[#282A2C]" />
            </div>
          ) : isError || !classInfo ? (
            <div className="my-8 p-10 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none text-center space-y-3">
              <span className="material-symbols-outlined text-[32px] text-red-500">
                error_outline
              </span>
              <p className="text-sm font-semibold text-gray-800 dark:text-slate-200">
                {classErrorMessage}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-5 py-2 text-xs font-bold rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 transition-all border-none cursor-pointer"
              >
                {t('retryClassContent')}
              </button>
            </div>
          ) : isPendingMember ? (
            <div className="my-8 p-10 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none text-center max-w-xl mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[30px]">hourglass_top</span>
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-gray-900 dark:text-[#E3E3E3]">
                  {tPage('pendingApprovalTitle')}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-[#8E918F] leading-relaxed">
                  {tPage('pendingApprovalDescPrefix')}{' '}
                  <strong className="text-gray-900 dark:text-[#E3E3E3]">
                    {resolvedClassInfo?.title || classInfo.title || classInfo.name}
                  </strong>
                  {tPage('pendingApprovalDescSuffix')}
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/classes"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 text-xs font-semibold transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                  <span>{tPage('backToListBtn')}</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Banner Section */}
              <ClassDetailBanner
                classInfo={resolvedClassInfo || classInfo}
                currentRole={effectiveRole}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                subjectsCount={bannerStats?.coursesCount ?? courses.length}
                studentsCount={bannerStats?.studentsCount ?? classInfo.enrolledCount ?? 0}
                assignmentsCount={assignmentsCount}
                sessionsCount={sessionsCount ?? undefined}
                instructorsCount={bannerStats?.teachersCount ?? 1}
                onCopyCode={handleCopyCode}
                onInviteClick={() => setIsInviteOpen(true)}
                onOpenSettings={() => handleTabChange('settings')}
                onOpenArchive={() => setIsArchiveOpen(true)}
                onOpenManageCode={() => setIsInviteOpen(true)}
                onOpenCreateSession={canManageSessions ? () => setIsCreateSessionOpen(true) : undefined}
                onLeaveClass={handleLeaveClass}
                showMasteryTab={Boolean(renderMasteryTab)}
              />

              {/* Content Tab Panes */}
              {activeTab === 'sessions' && (
                <ClassSessionsTab
                  classId={apiClassId}
                  classInfo={resolvedClassInfo || classInfo}
                  currentRole={effectiveRole}
                  onToast={showToast}
                />
              )}

              {activeTab === 'stream' && (
                <ClassStreamTab
                  classInfo={resolvedClassInfo || classInfo}
                  bannerStats={bannerStats}
                  announcements={announcements}
                  isLoadingAnnouncements={isAnnouncementsLoading}
                  announcementsError={announcementErrorMessage}
                  onRetryAnnouncements={overview?.viewer.canReadAnnouncements === false ? undefined
                    : () => void refetchAnnouncements()}
                  currentRole={effectiveRole}
                  canPostAnnouncements={canPostAnnouncements}
                  onNavigateTab={handleTabChange}
                  onOpenCreateAnnouncement={canPostAnnouncements ? () => setIsCreateAnnouncementOpen(true) : undefined}
                  onOpenCreateSession={canManageSessions ? () => setIsCreateSessionOpen(true) : undefined}
                  upcomingSessions={overview?.upcomingSessions}
                  recentSession={overview?.recentSession}
                  sessionsCount={sessionsCount}
                  isPostingAnnouncement={postAnnouncementMutation.isPending}
                  onPostAnnouncement={(payload) => {
                    postAnnouncementMutation.mutate(payload, {
                      onSuccess: () => showToast(tPage('announcementPostedToast')),
                      onError: () => showToast(tPage('announcementPostErrorToast')),
                    });
                  }}
                  onPinAnnouncement={canPostAnnouncements ? (announcementId, pin) => {
                    pinAnnouncementMutation.mutate(
                      { announcementId, pin },
                      {
                        onSuccess: () =>
                          showToast(pin ? tPage('announcementPinnedToast') : tPage('announcementUnpinnedToast')),
                        onError: () => showToast(tPage('announcementPinErrorToast')),
                      }
                    );
                  } : undefined}
                  onDeleteAnnouncement={canPostAnnouncements ? (announcementId) => {
                    deleteAnnouncementMutation.mutate(announcementId, {
                      onSuccess: () => showToast(tPage('announcementDeletedToast')),
                      onError: () => showToast(tPage('announcementDeleteErrorToast')),
                    });
                  } : undefined}
                  materials={materials}
                  onMaterialsPreviewVisible={loadMaterialsPreview}
                  materialsCount={materialsCount}
                  isMaterialsLoading={isMaterialsPreviewLoading}
                  isMaterialsError={isMaterialsPreviewError}
                  onToast={showToast}
                />
              )}

              {(activeTab === 'subjects' || activeTab === 'modules') && (
                <ClassSubjectsTab
                  courses={courses}
                  availableCourses={availableCourses}
                  currentRole={effectiveRole}
                  onAddExistingClick={() => setIsAddSubjectOpen(true)}
                  onCreateNewClick={() => router.push(`/courses/create?classId=${apiClassId}`)}
                  onAssignCourse={(courseId) => {
                    assignCourseMutation.mutate(courseId, {
                      onSuccess: () => showToast(tPage('subjectAddedToast')),
                      onError: () => showToast(tPage('subjectAddErrorToast')),
                    });
                  }}
                  onRemoveClick={(c) => setRemoveTarget(c)}
                  onAssignTeacherClick={(c) => setAssignTeacherTarget(c)}
                  onToast={showToast}
                />
              )}

              {(activeTab === 'assignments' || activeTab === 'gradebook') && (
                <ClassworkWorkspace
                  classId={apiClassId}
                  courses={courses.filter((course) => course.status === 'ACTIVE')}
                  view={activeTab}
                />
              )}

              {activeTab === 'mastery' && effectiveRole !== 'student' && renderMasteryTab?.({
                classId: apiClassId,
                courses: courses
                  .filter((course) => course.status === 'ACTIVE' && isUuid(course.id))
                  .map(({ id, name, code }) => ({ id, name, code })),
                isCoursesLoading,
                isArchived: classInfo.status === 'ARCHIVED',
              })}

              {activeTab === 'people' && (
                <ClassMembersTab
                  classInfo={classInfo}
                  members={members}
                  courses={courses}
                  currentRole={effectiveRole}
                  classCode={classInfo?.name || classInfo?.enrollmentKey || 'CS-202'}
                  onApproveMember={handleApproveMember}
                  onRejectMember={handleRemoveOrReject}
                  onInviteClick={() => setIsInviteOpen(true)}
                  onToast={showToast}
                />
              )}

              {activeTab === 'settings' && effectiveRole !== 'student' && (
                <ClassSettingsTab
                  classInfo={classInfo}
                  members={members}
                  onSaveClassInfo={(updates) => {
                    updateClassMutation.mutate(updates, {
                      onSuccess: () => showToast(tPage('saveSettingsToast')),
                      onError: () =>
                        showToast(tPage('saveSettingsErrorToast')),
                    });
                  }}
                  onInviteTeacher={(email) => {
                    inviteTeacherMutation.mutate(email, {
                      onSuccess: () => showToast(tPage('inviteInstructorToast', { email })),
                      onError: () => showToast(tPage('inviteInstructorErrorToast', { email })),
                    });
                  }}
                  onUpdateMemberRole={(userId, role) => {
                    updateMemberRoleMutation.mutate(
                      { userId, role },
                      {
                        onSuccess: () => showToast(tPage('updateRoleToast')),
                        onError: () => showToast(tPage('updateRoleErrorToast')),
                      }
                    );
                  }}
                  onRemoveMember={(userId, name) => {
                    removeMemberMutation.mutate(userId, {
                      onSuccess: () => showToast(tPage('removeInstructorToast', { name })),
                      onError: () => showToast(tPage('removeInstructorErrorToast', { name })),
                    });
                  }}
                  onRegenerateCode={() => showToast(tPage('regenerateCodeToast'))}
                  onOpenArchiveModal={() => setIsArchiveOpen(true)}
                  onDeleteSuccess={() => {
                    showToast(tPage('permanentDeleteToast'));
                    router.push('/classes');
                  }}
                />
              )}

              {activeTab === 'announcements' && (isAnnouncementsLoading ? (
                <p role="status" className="rounded-3xl bg-surface p-6 text-sm">{t('announcementsLoading')}</p>
              ) : announcementErrorMessage && announcements.length === 0 ? (
                <div role="alert" className="rounded-3xl bg-surface p-6 text-sm">
                  <p>{announcementErrorMessage}</p>
                  <button type="button" onClick={() => void refetchAnnouncements()} className="mt-3 font-semibold text-primary">
                    {t('retryClassContent')}
                  </button>
                </div>
              ) : (
                <ClassAnnouncementsTab
                  classId={classId}
                  announcements={announcements}
                  currentRole={effectiveRole}
                  onPublishAnnouncement={(ann) => {
                    postAnnouncementMutation.mutate({
                      title: ann.title,
                      content: ann.content,
                    });
                  }}
                  onPostClick={() => setIsCreateAnnouncementOpen(true)}
                  onToast={showToast}
                />
              ))}

              {activeTab === 'members' && (
                <ClassMembersTab
                  classInfo={classInfo}
                  members={members}
                  courses={courses}
                  currentRole={effectiveRole}
                  classCode={classInfo?.name || classInfo?.enrollmentKey || 'CS-202'}
                  onApproveMember={handleApproveMember}
                  onRejectMember={handleRemoveOrReject}
                  onInviteClick={() => setIsInviteOpen(true)}
                  onToast={showToast}
                />
              )}

              {activeTab === 'overview' && (
                <div className="bg-white dark:bg-[#1E1F20] rounded-3xl p-8 text-center space-y-4 border-none shadow-sm dark:shadow-none">
                  <div className="w-16 h-16 rounded-2xl bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] flex items-center justify-center mx-auto">
                    <span className="material-symbols-outlined text-3xl">grid_view</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#E3E3E3]">
                    {tPage('overviewHeading')}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-[#8E918F] max-w-md mx-auto">
                    {tPage('overviewSummary', { coursesCount: courses.length, studentsCount: classInfo?.enrolledCount ?? 0 })}
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleTabChange('stream')}
                      className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 transition-all cursor-pointer border-none shadow-xs"
                    >
                      {tPage('viewStreamBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabChange('gradebook')}
                      className="px-5 py-2.5 rounded-full text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] transition-colors cursor-pointer border-none bg-transparent"
                    >
                      {tPage('viewGradebookBtn')}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'materials' && (
                <ClassMaterialsTab
                  key={apiClassId}
                  classId={apiClassId}
                  courses={courses}
                  currentRole={effectiveRole}
                  onToast={showToast}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Socratic AI Tutor Popover Panel with zero borders */}
      {isAiPopoverOpen && (
        <div className="fixed bottom-20 right-6 w-96 max-w-[calc(100vw-2rem)] rounded-3xl bg-white dark:bg-[#1E1F20] shadow-2xl border-none z-50 overflow-hidden flex flex-col">
          {/* Popover Header */}
          <div className="p-4 bg-white dark:bg-[#1E1F20] text-gray-900 dark:text-[#E3E3E3] flex items-center justify-between border-b border-black/5 dark:border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] flex items-center justify-center text-blue-600 dark:text-[#A8C7FA]">
                <span className="material-symbols-outlined text-[20px]">psychology</span>
              </div>
              <div>
                <div className="font-semibold text-sm text-gray-900 dark:text-[#E3E3E3] leading-tight">{tPage('aiTutorTitle')}</div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {tPage('aiTutorSubtitle', { name: classInfo?.name || 'CS-202' })}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAiPopoverOpen(false)}
              className="text-gray-400 hover:text-gray-700 dark:hover:text-[#E3E3E3] transition-colors cursor-pointer border-none bg-transparent"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* Popover Conversation Body */}
          <div className="p-4 flex flex-col gap-3 max-h-80 overflow-y-auto bg-[#F0F4F8] dark:bg-[#131314] text-xs">
            {/* Quick Prompts */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E1F20] border-none shadow-xs">
              <p className="font-semibold text-blue-600 dark:text-[#A8C7FA] mb-1.5">{tPage('aiQuickPromptsLabel')}</p>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAskAi(tPage('aiQuickPrompt1Query'))}
                  className="text-left p-2 rounded-xl bg-[#F0F4F8] dark:bg-[#131314] hover:opacity-85 text-gray-800 dark:text-[#C4C7C5] text-xs transition-colors cursor-pointer border-none"
                >
                  {tPage('aiQuickPrompt1')}
                </button>
                <button
                  type="button"
                  onClick={() => handleAskAi(tPage('aiQuickPrompt2Query'))}
                  className="text-left p-2 rounded-xl bg-[#F0F4F8] dark:bg-[#131314] hover:opacity-85 text-gray-800 dark:text-[#C4C7C5] text-xs transition-colors cursor-pointer border-none"
                >
                  {tPage('aiQuickPrompt2')}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {aiChatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-2xl leading-relaxed text-xs ${msg.sender === 'user'
                    ? 'bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] self-end max-w-[85%]'
                    : 'bg-[#F0F4F8] dark:bg-[#131314] text-gray-800 dark:text-[#C4C7C5] border-none'
                    }`}
                >
                  {msg.text}
                </div>
              ))}
            </div>
          </div>

          {/* Popover Input Field */}
          <div className="p-3 bg-white dark:bg-[#1E1F20] border-t border-black/5 dark:border-white/5 flex items-center gap-2">
            <input
              type="text"
              value={aiInputText}
              onChange={(e) => setAiInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && aiInputText.trim()) {
                  handleAskAi(aiInputText.trim());
                  setAiInputText('');
                }
              }}
              placeholder={tPage('aiInputPlaceholder')}
              className="flex-1 bg-[#F0F4F8] dark:bg-[#131314] px-4 py-2 rounded-full text-xs text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 dark:placeholder:text-[#8E918F] border-none outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (aiInputText.trim()) {
                  handleAskAi(aiInputText.trim());
                  setAiInputText('');
                }
              }}
              className="w-8 h-8 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] flex items-center justify-center hover:brightness-95 transition-all cursor-pointer border-none shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <RemoveSubjectModal
        course={removeTarget}
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemoveSubjectConfirm}
      />

      <ArchiveModal
        classNameTitle={classInfo?.title || classInfo?.name || tPage('defaultClassName')}
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        onConfirm={handleArchiveConfirm}
      />

      <AddSubjectModal
        isOpen={isAddSubjectOpen}
        availableCourses={availableCourses}
        classMembers={members}
        onClose={() => setIsAddSubjectOpen(false)}
        onConfirm={handleAddSubjectsConfirm}
      />

      <AssignCourseTeacherModal
        isOpen={Boolean(assignTeacherTarget)}
        course={assignTeacherTarget}
        classMembers={members}
        isPending={updateClassCourseMutation.isPending}
        onClose={() => setAssignTeacherTarget(null)}
        onAssign={(courseId, teacherId) => {
          updateClassCourseMutation.mutate(
            { courseId, input: { teacherId } },
            {
              onSuccess: () => {
                setAssignTeacherTarget(null);
                showToast(tPage('assignTeacherSuccessToast'));
              },
              onError: (err) => {
                showToast(getUserFriendlyErrorMessage(err, tPage('assignTeacherErrorToast')));
              },
            }
          );
        }}
        onClearTeacher={(courseId) => {
          updateClassCourseMutation.mutate(
            { courseId, input: { clearTeacher: true } },
            {
              onSuccess: () => {
                setAssignTeacherTarget(null);
                showToast(tPage('clearTeacherSuccessToast'));
              },
              onError: (err) => {
                showToast(getUserFriendlyErrorMessage(err, tPage('assignTeacherErrorToast')));
              },
            }
          );
        }}
      />

      <CreateSubjectModal
        isOpen={isCreateSubjectOpen}
        classId={apiClassId}
        classNameTitle={classInfo?.title || classInfo?.name}
        classMembers={members}
        onClose={() => setIsCreateSubjectOpen(false)}
        onSuccess={(newSubject) => {
          refetch();
          showToast(tPage('subjectCreatedToast', { name: newSubject.name, code: newSubject.code }));
        }}
      />

      <InviteMemberModal
        classId={classInfo?.id ? normalizeClassApiId(classInfo.id) : apiClassId}
        classCode={classInfo?.enrollmentKey || classInfo?.name || ''}
        instructorName={classInfo?.instructor?.fullName || userFullName}
        enrolledCount={classInfo?.enrolledCount ?? 0}
        maxStudents={classInfo?.maxStudents ?? 60}
        endAt={classInfo?.endAt}
        currentRole={effectiveRole}
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onCodeRegenerated={() => {
          refetch();
        }}
        onInvite={(emails) => {
          setIsInviteOpen(false);
          showToast(tPage('invitedEmailsToast', { emails }));
        }}
        onToast={showToast}
      />

      <CreateAnnouncementModal
        isOpen={isCreateAnnouncementOpen}
        onClose={() => setIsCreateAnnouncementOpen(false)}
        classId={classId}
        classCode={classInfo?.name || classInfo?.enrollmentKey || 'CS-202'}
        classNameTitle={classInfo?.title || classInfo?.name || tPage('defaultClassName')}
        studentCount={bannerStats?.studentsCount ?? classInfo?.enrolledCount ?? 0}
        onPublish={(data) => {
          postAnnouncementMutation.mutate(
            {
              title: data.title,
              content: data.content,
            },
            {
              onSuccess: () => {
                showToast(tPage('announcementTitleToast', { title: data.title }));
              },
              onError: () => {
                showToast(tPage('announcementPostErrorToast'));
              },
            }
          );
        }}
        onToast={showToast}
      />

      <CreateSessionModal
        isOpen={isCreateSessionOpen}
        onClose={() => setIsCreateSessionOpen(false)}
        onSubmit={async (payload) => {
          await createSessionMutation.mutateAsync(payload);
          showToast(tPage('sessionCreatedToast'));
        }}
        rooms={rooms}
        isSubmitting={createSessionMutation.isPending}
        onTriggerConflict={(conflict) => {
          showToast(
            tPage('sessionConflictToast', { room: conflict.roomName, course: conflict.conflictingCourse })
          );
        }}
      />
    </div>
  );
}

