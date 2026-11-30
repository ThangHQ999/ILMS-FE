'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CustomSelect } from '@/components/shared';
import { useUserRole } from '@/hooks/useUserRole';
import { formatDateIso } from '@/features/timetable/services/timetable.service';
import { LessonSession } from '../types';

interface LessonSessionTableProps {
  sessions: LessonSession[];
  isLoading: boolean;
  isTeacher?: boolean;
  onSelectAttendance?: (session: LessonSession) => void;
  onOpenCreateModal?: () => void;
  onEditSession?: (session: LessonSession) => void;
  onDeleteSession?: (session: LessonSession) => void;
}

export const LessonSessionTable: React.FC<LessonSessionTableProps> = ({
  sessions,
  isLoading,
  isTeacher: propIsTeacher,
  onSelectAttendance,
  onOpenCreateModal,
  onEditSession,
  onDeleteSession,
}) => {
  const t = useTranslations('lessonSessions.sessionTable');
  const { isTeacher: roleIsTeacher } = useUserRole();
  const isTeacher = propIsTeacher !== undefined ? propIsTeacher : roleIsTeacher;
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const todayStr = formatDateIso();

  const filteredSessions = sessions.filter((session) => {
    const matchesSearch =
      session.roomName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.sessionDate.includes(searchTerm) ||
      (session.note && session.note.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;
    const total = session.totalStudents ?? 0;
    const attended = session.attendedCount ?? 0;
    const isFullyAttended = attended >= total && total > 0;

    if (statusFilter === 'all') return true;
    if (statusFilter === 'checked') return isFullyAttended;
    if (statusFilter === 'unchecked') return attended === 0 && session.status === 'SCHEDULED';
    if (statusFilter === 'in_progress') return !isFullyAttended && (attended > 0 || session.status === 'IN_PROGRESS');
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Action Bar & Filter Bar */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 bg-white dark:bg-[#1E1F20] p-4 rounded-3xl border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Date Range Filter */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F0F4F9] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] text-xs font-semibold whitespace-nowrap border-none">
            <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">calendar_month</span>
            <span className="font-mono">01/10/2024 - 31/12/2024</span>
            <span className="material-symbols-outlined text-[16px] text-[#747775] dark:text-[#8E918F]">arrow_drop_down</span>
          </div>

          {/* Status Dropdown Selector */}
          <CustomSelect<string>
            variant="pill"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: t('filterAll') },
              { value: 'checked', label: t('filterChecked') },
              { value: 'in_progress', label: t('filterInProgress') },
              { value: 'unchecked', label: t('filterUnchecked') },
            ]}
            className="min-w-[165px]"
          />

          {/* Room / Date Search Field */}
          <div className="relative flex-1 min-w-[220px]">
            <span className="material-symbols-outlined text-[18px] text-[#747775] dark:text-[#8E918F] absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2.5 rounded-full bg-[#F0F4F9] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] placeholder-[#8E918F] text-xs sm:text-sm outline-none border-none transition-all"
              type="text"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 justify-end">
          <button
            type="button"
            className="flex items-center gap-2 bg-[#F0F4F9] hover:bg-[#E1E5EA] dark:bg-[#282A2C] dark:hover:bg-[#333537] text-[#1F1F1F] dark:text-[#E3E3E3] font-medium rounded-full px-5 py-2.5 whitespace-nowrap transition-colors text-xs cursor-pointer border-none shadow-none"
          >
            <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">file_download</span>
            <span>{t('exportExcel')}</span>
          </button>
          {isTeacher && (
            <button
              onClick={onOpenCreateModal}
              className="bg-[#D3E3FD] hover:bg-[#B9D0F9] text-[#041E49] dark:bg-[#A8C7FA] dark:hover:bg-[#8AB4F8] dark:text-[#062E6F] font-medium rounded-full px-6 py-2.5 whitespace-nowrap transition-colors text-xs flex items-center gap-2 cursor-pointer border-none shadow-none"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>{t('createSession')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-[#1E1F20] rounded-3xl p-6 border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col gap-4">
        <div className="flex items-center justify-between pb-1">
          <div>
            <h2 className="text-base font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">{t('title')}</h2>
            <p className="text-xs text-[#747775] dark:text-[#8E918F]">{t('subtitle')}</p>
          </div>
          <span className="text-xs font-mono text-[#747775] dark:text-[#8E918F]">{t('showingCount', { count: filteredSessions.length })}</span>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-[#747775] dark:text-[#8E918F]">
            <div className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-[#0B57D0] dark:border-[#A8C7FA] border-t-transparent rounded-full animate-spin" />
              <span>{t('loading')}</span>
            </div>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#747775] dark:text-[#8E918F]">
            {t('empty')}
          </div>
        ) : (
          <>
            {/* A. Mobile Session Cards (md:hidden) */}
            <div className="md:hidden flex flex-col gap-3">
              {filteredSessions.map((session) => {
                const total = session.totalStudents ?? 0;
                const attended = session.attendedCount ?? 0;
                const isFullyAttended = attended >= total && total > 0;
                const isToday = session.sessionDate === todayStr;

                return (
                  <div
                    key={session.lessonSessionId}
                    className="p-4 rounded-2xl bg-[#F0F4F9]/60 dark:bg-[#282A2C]/40 border border-slate-200/60 dark:border-white/5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#1F1F1F] dark:text-[#E3E3E3]">
                          {session.sessionDate}
                        </span>
                        {isToday && (
                          <span className="px-2 py-0.5 rounded-full bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA] text-[10px] font-bold">
                            {t('today')}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#0B57D0] dark:text-[#A8C7FA]">
                        {session.startTime} - {session.endTime}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 text-xs text-slate-700 dark:text-[#C4C7C5]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                          {t('shiftRange', { start: session.startShift, end: session.endShift })}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[15px] text-[#0B57D0] dark:text-[#A8C7FA]">
                            meeting_room
                          </span>
                          <span>{session.roomName}</span>
                        </span>
                      </div>
                      {session.note && (
                        <p className="text-[11px] text-[#747775] dark:text-[#8E918F] line-clamp-2 italic">
                          {session.note}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/5">
                      {isFullyAttended ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C4EED0] text-[#0D652D] dark:bg-[#142E20] dark:text-[#81C995] text-[11px] font-semibold">
                          <span className="material-symbols-outlined text-[14px]">check_circle</span>
                          {t('statusChecked', { attended, total })}
                        </span>
                      ) : attended > 0 || session.status === 'IN_PROGRESS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA] text-[11px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] animate-pulse" />
                          {t('statusInProgress', { attended, total })}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#282A2C] text-[#747775] dark:text-[#8E918F] text-[11px] font-medium">
                          <span className="material-symbols-outlined text-[14px]">schedule</span>
                          {t('statusUnchecked', { total })}
                        </span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {isTeacher && onSelectAttendance && (
                          <button
                            type="button"
                            onClick={() => onSelectAttendance(session)}
                            className="px-3.5 py-1.5 rounded-full bg-[#0B57D0] text-white hover:bg-[#0842a0] dark:bg-[#A8C7FA] dark:text-[#062E6F] text-xs font-semibold flex items-center gap-1 border-none cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px]">how_to_reg</span>
                            <span>{t('attendBtn')}</span>
                          </button>
                        )}
                        {isTeacher && (
                          <>
                            {onEditSession && (
                              <button
                                type="button"
                                onClick={() => onEditSession(session)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#333538] flex items-center justify-center text-slate-700 dark:text-[#C4C7C5] border-none cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[15px]">edit</span>
                              </button>
                            )}
                            {onDeleteSession && (
                              <button
                                type="button"
                                onClick={() => onDeleteSession(session)}
                                className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-400 border-none cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[15px]">delete</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* B. Desktop Table View (hidden md:block) */}
            <div className="hidden md:block w-full overflow-x-auto rounded-2xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F0F4F9] dark:bg-[#282A2C]/60 text-[#747775] dark:text-[#8E918F] text-xs uppercase tracking-wider">
                    <th className="py-3 px-4 rounded-l-2xl">{t('colDate')}</th>
                    <th className="py-3 px-4">{t('colTime')}</th>
                    <th className="py-3 px-4">{t('colRoom')}</th>
                    <th className="py-3 px-4">{t('colStatus')}</th>
                    <th className="py-3 px-4 min-w-[240px]">{t('colNote')}</th>
                    <th className="py-3 px-4 text-right rounded-r-2xl">{t('colActions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F9] dark:divide-[#282A2C]/50 text-[#444746] dark:text-[#C4C7C5] text-xs">
                  {filteredSessions.map((session) => {
                    const total = session.totalStudents ?? 0;
                    const attended = session.attendedCount ?? 0;
                    const isFullyAttended = attended >= total && total > 0;

                    return (
                      <tr key={session.lessonSessionId} className="hover:bg-[#F0F4F9]/60 dark:hover:bg-[#282A2C]/40 transition-colors">
                        <td className="py-3.5 px-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-2xl bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA] flex items-center justify-center font-bold font-mono text-xs">
                              {session.sessionDate.slice(-2)}
                            </div>
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">{session.sessionDate}</span>
                                {session.sessionDate === todayStr && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA] text-[10px] uppercase font-bold whitespace-nowrap border-none">{t('today')}</span>
                                )}
                              </div>
                              <span className="text-[11px] text-[#747775] dark:text-[#8E918F]">{session.instructorName || t('instructorFallback')}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">{session.startTime} - {session.endTime}</span>
                            <span className="text-[11px] text-[#747775] dark:text-[#8E918F]">{t('shiftRange', { start: session.startShift, end: session.endShift })}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-middle">
                          <span className="inline-flex items-center gap-1 text-[#444746] dark:text-[#C4C7C5] font-mono font-semibold">
                            <span className="material-symbols-outlined text-[16px] text-[#0B57D0] dark:text-[#A8C7FA]">computer</span>
                            {session.roomName}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 align-middle">
                          {isFullyAttended ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#C4EED0] text-[#0D652D] dark:bg-[#142E20] dark:text-[#81C995] text-[11px] font-medium whitespace-nowrap border-none">
                              <span className="material-symbols-outlined text-[14px]">check_circle</span>
                              {t('statusChecked', { attended, total })}
                            </span>
                          ) : attended > 0 || session.status === 'IN_PROGRESS' ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA] text-[11px] font-medium whitespace-nowrap border-none">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] animate-pulse" />
                              {t('statusInProgress', { attended, total })}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0F4F9] text-[#444746] dark:bg-[#282A2C] dark:text-[#C4C7C5] text-[11px] font-medium whitespace-nowrap border-none">
                              <span className="material-symbols-outlined text-[14px]">schedule</span>
                              {t('statusUnchecked', { total })}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 align-middle">
                          <p className="line-clamp-1 font-medium text-[#444746] dark:text-[#C4C7C5]">{session.note || t('noNote')}</p>
                        </td>
                        <td className="py-3.5 px-4 text-right align-middle">
                          <div className="flex items-center justify-end gap-1.5">
                            {isTeacher && onSelectAttendance && (
                              <button
                                onClick={() => onSelectAttendance(session)}
                                className={`inline-flex items-center gap-1 text-xs font-medium px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors cursor-pointer border-none shadow-none ${
                                  isFullyAttended
                                    ? 'bg-transparent hover:bg-[#F0F4F9] text-[#0B57D0] dark:hover:bg-[#282A2C] dark:text-[#A8C7FA]'
                                    : 'bg-[#D3E3FD] hover:bg-[#B9D0F9] text-[#041E49] dark:bg-[#A8C7FA] dark:hover:bg-[#8AB4F8] dark:text-[#062E6F]'
                                }`}
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  {isFullyAttended ? 'visibility' : 'how_to_reg'}
                                </span>
                                <span>{isFullyAttended ? t('viewBtn') : t('attendBtn')}</span>
                              </button>
                            )}

                            {isTeacher && onEditSession && (
                              <button
                                type="button"
                                onClick={() => onEditSession(session)}
                                title={t('editTitle')}
                                className="w-8 h-8 rounded-full bg-[#F0F4F9] hover:bg-[#E1E5EA] dark:bg-[#282A2C] dark:hover:bg-[#333537] text-gray-700 dark:text-[#C4C7C5] flex items-center justify-center transition-colors border-none cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[16px]">edit</span>
                              </button>
                            )}

                            {isTeacher && onDeleteSession && (
                              <button
                                type="button"
                                onClick={() => onDeleteSession(session)}
                                title={t('deleteTitle')}
                                className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-colors border-none cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Live Session Sticky Prompt Banner - Chỉ hiển thị cho Giảng viên */}
      {isTeacher && onSelectAttendance && (
        <div className="p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-none flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA] flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">timer</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">{t('liveBannerTitle')}</h4>
              <p className="text-xs text-[#747775] dark:text-[#8E918F]">{t('liveBannerDesc')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={() => {
                const live = sessions.find((s) => s.status === 'IN_PROGRESS') || sessions[0];
                if (live) onSelectAttendance(live);
              }}
              className="w-full md:w-auto bg-[#D3E3FD] hover:bg-[#B9D0F9] text-[#041E49] dark:bg-[#A8C7FA] dark:hover:bg-[#8AB4F8] dark:text-[#062E6F] font-medium rounded-full px-6 py-2.5 whitespace-nowrap transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer border-none shadow-none"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
              <span>{t('liveBannerAction')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
