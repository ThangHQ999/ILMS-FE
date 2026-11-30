'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { CustomSelect } from '@/components/shared';
import { LessonSession } from '../types';

interface AttendanceHeroBannerProps {
  session: LessonSession;
  sessions?: LessonSession[];
  onSelectSession?: (sessionId: string) => void;
  onBack: () => void;
  onMarkAllPresent: () => void;
  onRefresh: () => void;
  totalStudents: number;
  checkedCount: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  isLocked?: boolean;
}

export const AttendanceHeroBanner: React.FC<AttendanceHeroBannerProps> = ({
  session,
  sessions = [],
  onSelectSession,
  onBack,
  onMarkAllPresent,
  onRefresh,
  totalStudents,
  checkedCount,
  presentCount,
  lateCount,
  absentCount,
  excusedCount,
  isLocked = false,
}) => {
  const t = useTranslations('lessonSessions.hero');
  const presentPct = totalStudents > 0 ? ((presentCount / totalStudents) * 100).toFixed(1) : '0';
  const latePct = totalStudents > 0 ? ((lateCount / totalStudents) * 100).toFixed(1) : '0';
  const absentPct = totalStudents > 0 ? (((absentCount + excusedCount) / totalStudents) * 100).toFixed(1) : '0';

  const isRawUuid = (val?: string | null) =>
    Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim()));

  const displayClassName =
    (!isRawUuid(session.className) && session.className) ||
    session.note ||
    t('defaultClassName');

  const displayRoomName =
    !session.roomName || session.roomName.trim() === ''
      ? t('onlineRoom')
      : isRawUuid(session.roomName)
      ? t('defaultRoom')
      : session.roomName;

  return (
    <div className="flex flex-col gap-6">
      {/* Back Link & Session Quick Selector & Fast Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[#0B57D0] hover:bg-[#F0F4F9] dark:text-[#A8C7FA] dark:hover:bg-[#282A2C] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors group border-none cursor-pointer self-start"
        >
          <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-0.5 transition-transform">
            arrow_back
          </span>
          <span>{t('backToSessions')}</span>
        </button>

        {/* Dropdown selector to choose attendance day / session */}
        {sessions && sessions.length > 0 && onSelectSession && (
          <div className="flex items-center gap-2 bg-white dark:bg-[#1E1F20] px-3.5 py-1.5 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 self-start md:self-auto">
            <span className="material-symbols-outlined text-[#0B57D0] dark:text-[#A8C7FA] text-[18px]">
              event_repeat
            </span>
            <span className="text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] whitespace-nowrap hidden sm:inline">
              {t('selectAttendanceDay')}
            </span>
            <CustomSelect<string>
              value={session.lessonSessionId}
              onChange={onSelectSession}
              options={sessions.map((s) => {
                const roomText = !s.roomName || isRawUuid(s.roomName) ? t('defaultRoom') : s.roomName;
                const shiftText = s.startShift && s.endShift ? t('shiftRange', { start: s.startShift, end: s.endShift }) : t('shiftLabel');
                const noteText =
                  s.note && !isRawUuid(s.note) && !/^CA-?\d+$/i.test(s.note)
                    ? s.note
                    : shiftText;
                const isCompleted = s.status === 'COMPLETED';
                const isCurrent = s.lessonSessionId === session.lessonSessionId;
                return {
                  value: s.lessonSessionId,
                  label: `${s.sessionDate} • ${s.startTime}-${s.endTime} (${noteText})${isCompleted ? ' ✓' : ''}`,
                  sublabel: `${roomText} • ${s.instructorName || 'ThS. Nguyễn Văn An'}${isCompleted ? t('lockedTag') : ''}`,
                  icon: isCompleted ? 'task_alt' : isCurrent ? 'event_available' : 'schedule',
                };
              })}
              variant="pill"
              className="max-w-[240px] sm:max-w-[320px] md:max-w-[380px]"
              triggerClassName="h-8 text-xs font-semibold rounded-xl bg-[#F0F4F9] dark:bg-[#282A2C] border-none px-3"
              popupClassName="w-[360px] max-w-[90vw]"
            />
          </div>
        )}

        <div className="flex items-center gap-2 self-end md:self-auto">
          <span className="font-mono text-xs text-[#747775] dark:text-[#8E918F]">
            {t('sessionCodeLabel', {
              code:
                session.sessionCode ||
                (isRawUuid(session.lessonSessionId)
                  ? session.lessonSessionId.slice(0, 8).toUpperCase()
                  : session.lessonSessionId || 'SES-2024-B1-09'),
            })}
          </span>
          <button
            type="button"
            className="flex items-center gap-1.5 bg-[#F0F4F9] hover:bg-[#E1E5EA] text-[#1F1F1F] dark:bg-[#282A2C] dark:hover:bg-[#333537] dark:text-[#E3E3E3] font-medium rounded-full px-4 py-2 text-xs whitespace-nowrap transition-colors border-none shadow-none cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-[#0B57D0] dark:text-[#A8C7FA]">download</span>
            <span>{t('exportExcel')}</span>
          </button>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="bg-white dark:bg-[#1E1F20] rounded-3xl p-4 sm:p-6 relative overflow-hidden border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {totalStudents === 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border-none bg-[#F0F4F9] text-[#747775] dark:bg-[#282A2C] dark:text-[#8E918F]">
                  <span className="w-2 h-2 rounded-full bg-[#747775] dark:bg-[#8E918F]" />
                  {t('noStudentsCount')}
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border-none ${
                    isLocked || checkedCount >= totalStudents
                      ? 'bg-[#C4EED0] text-[#0D652D] dark:bg-[#142E20] dark:text-[#81C995]'
                      : 'bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isLocked || checkedCount >= totalStudents
                        ? 'bg-[#0D652D] dark:bg-[#81C995]'
                        : 'bg-[#0B57D0] dark:bg-[#A8C7FA] animate-pulse'
                    }`}
                  />
                  {isLocked
                    ? t('statusLocked', { checked: checkedCount, total: totalStudents })
                    : checkedCount >= totalStudents
                    ? t('statusCompleted', { checked: checkedCount, total: totalStudents })
                    : t('statusInProgress', { checked: checkedCount, total: totalStudents })}
                </span>
              )}
              <span className="font-mono text-xs text-[#747775] dark:text-[#8E918F]">
                {t('courseCodeLabel', { code: session.subjectCode || 'INT1434' })}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3]">
              {displayClassName}
            </h1>
            <div className="flex items-center flex-wrap gap-x-4 gap-y-2 mt-1 text-xs text-[#747775] dark:text-[#8E918F]">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#0B57D0] dark:text-[#A8C7FA]">calendar_month</span>
                <span className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">{session.sessionDate}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#0B57D0] dark:text-[#A8C7FA]">schedule</span>
                <span>
                  {t('timeShiftText', {
                    startTime: session.startTime,
                    endTime: session.endTime,
                    startShift: session.startShift,
                    endShift: session.endShift,
                  })}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#0B57D0] dark:text-[#A8C7FA]">meeting_room</span>
                <span className="font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">{displayRoomName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#8E918F]">badge</span>
                <span>{session.instructorName || 'ThS. Nguyễn Văn An'}</span>
              </div>
            </div>
          </div>

          {/* Quick 1-Click Action */}
          <div className="flex items-center gap-2.5 self-stretch sm:self-start lg:self-center shrink-0">
            <button
              onClick={onMarkAllPresent}
              disabled={totalStudents === 0 || isLocked}
              type="button"
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 font-medium rounded-full px-5 py-2.5 text-xs whitespace-nowrap transition-colors border-none shadow-none ${
                totalStudents === 0 || isLocked
                  ? 'bg-[#F0F4F9] text-[#747775] dark:bg-[#282A2C] dark:text-[#8E918F] opacity-50 cursor-not-allowed'
                  : 'bg-[#C4EED0] hover:bg-[#A8E5BA] text-[#0D652D] dark:bg-[#142E20] dark:hover:bg-[#1A3D2A] dark:text-[#81C995] cursor-pointer'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">done_all</span>
              <span>{t('markAllPresent')}</span>
            </button>
            <button
              onClick={onRefresh}
              title={t('refreshStatusTitle')}
              className="w-10 h-10 shrink-0 rounded-full bg-[#F0F4F9] hover:bg-[#E1E5EA] text-[#444746] dark:bg-[#282A2C] dark:hover:bg-[#333537] dark:text-[#C4C7C5] flex items-center justify-center transition-colors border-none shadow-none cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Quick Metric Cards (2x2 on Mobile, 4 Cols on Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <div className="bg-white dark:bg-[#1E1F20] rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 flex items-center justify-between border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#444746] dark:text-[#C4C7C5] uppercase tracking-wider block truncate">{t('totalStudents')}</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl sm:text-2xl font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">{totalStudents}</span>
              <span className="text-[11px] sm:text-xs text-[#444746] dark:text-[#C4C7C5]">SV</span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] flex items-center justify-center text-[#444746] dark:text-[#8E918F] shrink-0">
            <span className="material-symbols-outlined text-[18px] sm:text-[22px]">group</span>
          </div>
        </div>

        <div className="bg-[#C4EED0] dark:bg-[#142E20] rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 flex items-center justify-between border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#0D652D] dark:text-[#81C995] uppercase tracking-wider block truncate">{t('present')}</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl sm:text-2xl font-bold text-[#0D652D] dark:text-[#81C995]">{presentCount}</span>
              <span className="text-[10px] sm:text-[11px] font-mono text-[#0D652D] dark:text-[#81C995] px-1 py-0.5 rounded">{presentPct}%</span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#0D652D]/15 dark:bg-[#81C995]/20 text-[#0D652D] dark:text-[#81C995] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px] sm:text-[22px]">check_circle</span>
          </div>
        </div>

        <div className="bg-[#FCEBA4] dark:bg-[#3C2A1E] rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 flex items-center justify-between border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#725200] dark:text-[#FFB784] uppercase tracking-wider block truncate">{t('late')}</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl sm:text-2xl font-bold text-[#725200] dark:text-[#FFB784]">{lateCount}</span>
              <span className="text-[10px] sm:text-[11px] font-mono text-[#725200] dark:text-[#FFB784] px-1 py-0.5 rounded">{latePct}%</span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#725200]/15 dark:bg-[#FFB784]/20 text-[#725200] dark:text-[#FFB784] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px] sm:text-[22px]">schedule</span>
          </div>
        </div>

        <div className="bg-[#FAD2CF] dark:bg-[#3C1919] rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 flex items-center justify-between border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#B3261E] dark:text-[#F28B82] uppercase tracking-wider block truncate">{t('absent')}</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl sm:text-2xl font-bold text-[#B3261E] dark:text-[#F28B82]">{absentCount + excusedCount}</span>
              <span className="text-[10px] sm:text-[11px] font-mono text-[#B3261E] dark:text-[#F28B82] px-1 py-0.5 rounded">
                {absentPct}%
              </span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#B3261E]/15 dark:bg-[#F28B82]/20 text-[#B3261E] dark:text-[#F28B82] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px] sm:text-[22px]">cancel</span>
          </div>
        </div>
      </div>
    </div>
  );
};
