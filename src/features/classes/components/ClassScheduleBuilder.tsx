'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { CustomSelect } from '@/components/shared';
import { useCurrentUser } from '@/features/auth';
import type {
  ClassScheduleItem,
  ScheduleConflictItem,
  ScheduleDayOfWeek,
} from '../schemas/class.schema';
import {
  getScheduleRooms,
  getScheduleTimeSlots,
  searchScheduleTeachers,
  type ScheduleRoomOption,
  type ScheduleTeacherOption,
  type ScheduleTimeSlotOption,
} from '../services/class.service';
import {
  countScheduledSessions,
  findDefaultZoomRoomId,
  SCHEDULE_DAY_OF_WEEK_OPTIONS,
} from '../utils/classSchedule.utils';

export interface ClassScheduleDraftRow extends ClassScheduleItem {
  localId: string;
  useCustomTime?: boolean;
  teacherDisplayName?: string;
  teacherAvatarUrl?: string | null;
}

function TeacherAvatar({
  name,
  avatarUrl,
}: {
  name?: string | null;
  avatarUrl?: string | null;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const trimmedUrl = avatarUrl?.trim();
  const hasValidUrl = Boolean(
    trimmedUrl &&
      (trimmedUrl.startsWith('http://') ||
        trimmedUrl.startsWith('https://') ||
        trimmedUrl.startsWith('/') ||
        trimmedUrl.startsWith('data:image/'))
  );
  const initial = (name?.trim().charAt(0) || 'G').toUpperCase();

  if (hasValidUrl && trimmedUrl && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={trimmedUrl}
        alt={name || 'Teacher'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-6 h-6 rounded-full object-cover shrink-0 ring-1 ring-black/10 dark:ring-white/15"
      />
    );
  }
  return (
    <span className="w-6 h-6 rounded-full bg-[#D3E3FD] dark:bg-[#162B4D] text-[#041E49] dark:text-[#A8C7FA] text-[10px] font-bold flex items-center justify-center shrink-0">
      {initial}
    </span>
  );
}

interface ClassScheduleBuilderProps {
  startAt: string;
  endAt: string;
  rows: ClassScheduleDraftRow[];
  onChange: (rows: ClassScheduleDraftRow[]) => void;
  conflicts: ScheduleConflictItem[];
  isSubmitting: boolean;
  onDismissConflicts: () => void;
  onSkipConflictsAndSubmit: () => void;
  onRequireDates?: () => void;
  dateRequirementError?: string;
  rowErrors?: Record<number, { dayOfWeek?: string; endTime?: string }>;
}

export function ClassScheduleBuilder({
  startAt,
  endAt,
  rows,
  onChange,
  conflicts,
  isSubmitting,
  onDismissConflicts,
  onSkipConflictsAndSubmit,
  onRequireDates,
  dateRequirementError,
  rowErrors,
}: ClassScheduleBuilderProps) {
  const tCreate = useTranslations('classes.createPage');
  const { data: currentUser } = useCurrentUser();
  const [timeSlots, setTimeSlots] = useState<ScheduleTimeSlotOption[]>([]);
  const [rooms, setRooms] = useState<ScheduleRoomOption[]>([]);
  const [teacherSearchRowId, setTeacherSearchRowId] = useState<string | null>(null);
  const [teacherQuery, setTeacherQuery] = useState('');
  const [teacherResults, setTeacherResults] = useState<ScheduleTeacherOption[]>([]);
  const [isSearchingTeachers, setIsSearchingTeachers] = useState(false);

  const defaultZoomRoomId = useMemo(() => findDefaultZoomRoomId(rooms), [rooms]);

  useEffect(() => {
    let active = true;
    void Promise.all([getScheduleTimeSlots(), getScheduleRooms()]).then(([slots, roomList]) => {
      if (!active) return;
      setTimeSlots(slots);
      setRooms(roomList);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!defaultZoomRoomId || rows.length === 0) return;
    if (rows.some((r) => !r.roomId)) {
      onChange(rows.map((r) => (r.roomId ? r : { ...r, roomId: defaultZoomRoomId })));
    }
  }, [defaultZoomRoomId, rows, onChange]);

  useEffect(() => {
    if (!teacherSearchRowId || !teacherQuery.trim()) {
      setTeacherResults([]);
      return;
    }
    let cancelled = false;
    setIsSearchingTeachers(true);
    const timer = window.setTimeout(() => {
      void searchScheduleTeachers(teacherQuery).then((res) => {
        if (!cancelled) {
          setTeacherResults(res);
          setIsSearchingTeachers(false);
        }
      });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [teacherSearchRowId, teacherQuery]);

  const estimatedSessions = useMemo(
    () => countScheduledSessions(startAt, endAt, rows),
    [startAt, endAt, rows]
  );

  const handleAddRow = () => {
    if (!startAt.trim() || !endAt.trim()) {
      onRequireDates?.();
    }
    const defaultSlot = timeSlots[0];
    const nextRow: ClassScheduleDraftRow = {
      localId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dayOfWeek: 'MONDAY',
      timeSlotId: defaultSlot?.id,
      useCustomTime: !defaultSlot,
      startTime: defaultSlot ? undefined : '07:00',
      endTime: defaultSlot ? undefined : '09:00',
      roomId: defaultZoomRoomId,
      teacherId: undefined,
      teacherDisplayName: undefined,
      note: '',
    };
    onChange([...rows, nextRow]);
  };

  const updateRow = (localId: string, patch: Partial<ClassScheduleDraftRow>) => {
    onChange(rows.map((r) => (r.localId === localId ? { ...r, ...patch } : r)));
  };

  const removeRow = (localId: string) => {
    onChange(rows.filter((r) => r.localId !== localId));
  };

  return (
    <section className="bg-white dark:bg-[#1E1F20] rounded-3xl p-6 sm:p-7 shadow-sm dark:shadow-none space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-[#E3E3E3] flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">
              calendar_month
            </span>
            <span>{tCreate('scheduleSectionTitle')}</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-[#8E918F] mt-0.5">
            {tCreate('scheduleSectionDesc')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddRow}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D3E3FD] hover:bg-[#c2d7fa] dark:bg-[#162B4D] dark:hover:bg-[#1e3a66] text-[#041E49] dark:text-[#A8C7FA] text-xs font-semibold transition-colors cursor-pointer shrink-0 self-start sm:self-auto border-none"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          <span>{tCreate('scheduleAddBtn')}</span>
        </button>
      </div>

      {dateRequirementError && (
        <div className="px-3.5 py-2.5 rounded-2xl bg-red-50 dark:bg-[#3C1919] text-[#B3261E] dark:text-[#FFB4AB] text-xs font-medium flex items-center gap-2 border border-red-200 dark:border-[#93000A]/60">
          <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
          <span>{dateRequirementError}</span>
        </div>
      )}

      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!startAt || !endAt ? (
            <span className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-medium">
              {tCreate('scheduleNeedDatesHint')}
            </span>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-[#162B4D]/60 text-[#0B57D0] dark:text-[#A8C7FA] font-semibold">
              {tCreate('scheduleEstimatedCount', { count: estimatedSessions })}
            </span>
          )}
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-[#3C1919] border border-red-200 dark:border-[#93000A]/60 space-y-3">
          <div className="flex items-start gap-2.5 text-[#B3261E] dark:text-[#FFB4AB]">
            <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">
              event_busy
            </span>
            <div className="space-y-1">
              <p className="text-xs sm:text-sm font-bold">{tCreate('conflictTitle')}</p>
              <p className="text-xs leading-relaxed">
                {tCreate('conflictDesc', { count: conflicts.length })}
              </p>
            </div>
          </div>

          <ul className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {conflicts.map((c, idx) => (
              <li
                key={`${c.sessionDate ?? 'row'}-${idx}`}
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-[#1E1F20]/90 text-xs text-gray-800 dark:text-[#E3E3E3] flex flex-wrap items-center justify-between gap-2"
              >
                <span className="font-semibold text-[#B3261E] dark:text-[#FFB4AB]">
                  {c.sessionDate || c.dayOfWeek || '—'}
                  {c.startTime && c.endTime ? ` (${c.startTime.slice(0, 5)} - ${c.endTime.slice(0, 5)})` : ''}
                </span>
                <span className="text-gray-600 dark:text-[#C4C7C5]">
                  {c.reason || c.conflictingClassName || c.conflictCode}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onDismissConflicts}
              className="px-4 py-2 rounded-full bg-white dark:bg-[#1E1F20] text-gray-700 dark:text-[#E3E3E3] text-xs font-semibold border border-slate-200 dark:border-[#3c4043] cursor-pointer"
            >
              {tCreate('conflictEditBtn')}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onSkipConflictsAndSubmit}
              className="px-4 py-2 rounded-full bg-[#B3261E] hover:bg-[#93000A] text-white text-xs font-semibold cursor-pointer border-none disabled:opacity-50"
            >
              {tCreate('conflictSkipAndCreateBtn')}
            </button>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl bg-[#F8FAFD] dark:bg-[#131314] p-4 text-xs text-gray-500 dark:text-[#8E918F]">
          {tCreate('scheduleEmptyHint')}
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row, rowIdx) => {
            const currentRowErrors = rowErrors?.[rowIdx];
            const slotOptions = [
              ...timeSlots.map((slot) => ({
                value: slot.id,
                label: `${slot.name} (${slot.startTime.slice(0, 5)} - ${slot.endTime.slice(0, 5)})`,
              })),
              { value: 'CUSTOM', label: tCreate('scheduleCustomTimeOption') },
            ];
            const roomOptions = [
              { value: '', label: tCreate('scheduleDefaultOnlineRoom') },
              ...rooms.map((r) => ({
                value: r.id,
                label: r.type ? `${r.name} (${r.type})` : r.name,
              })),
            ];

            return (
              <div
                key={row.localId}
                className="rounded-2xl bg-[#F8FAFD] dark:bg-[#131314] p-4 space-y-3 border border-slate-200/70 dark:border-[#282A2C]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-[#C4C7C5] mb-1">
                      {tCreate('scheduleDayLabel')}
                    </label>
                    <CustomSelect<ScheduleDayOfWeek>
                      value={row.dayOfWeek}
                      onChange={(val) => updateRow(row.localId, { dayOfWeek: val })}
                      options={SCHEDULE_DAY_OF_WEEK_OPTIONS.map((d) => ({
                        value: d.value,
                        label: tCreate(`days.${d.value}`),
                      }))}
                      triggerClassName="bg-white dark:bg-[#1E1F20] border-none rounded-xl h-10 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-[#C4C7C5] mb-1">
                      {tCreate('scheduleSlotLabel')}
                    </label>
                    <CustomSelect<string>
                      value={row.useCustomTime ? 'CUSTOM' : (row.timeSlotId ?? 'CUSTOM')}
                      onChange={(val) => {
                        if (val === 'CUSTOM') {
                          updateRow(row.localId, {
                            useCustomTime: true,
                            timeSlotId: undefined,
                            startTime: row.startTime || '07:00',
                            endTime: row.endTime || '09:00',
                          });
                        } else {
                          updateRow(row.localId, {
                            useCustomTime: false,
                            timeSlotId: val,
                            startTime: undefined,
                            endTime: undefined,
                          });
                        }
                      }}
                      options={slotOptions}
                      triggerClassName="bg-white dark:bg-[#1E1F20] border-none rounded-xl h-10 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-[#C4C7C5] mb-1">
                      {tCreate('scheduleRoomLabel')}
                    </label>
                    <CustomSelect<string>
                      value={row.roomId ?? ''}
                      onChange={(val) =>
                        updateRow(row.localId, { roomId: val ? val : undefined })
                      }
                      options={roomOptions}
                      triggerClassName="bg-white dark:bg-[#1E1F20] border-none rounded-xl h-10 text-xs"
                    />
                  </div>
                </div>
                {currentRowErrors?.dayOfWeek && (
                  <p className="text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                    {currentRowErrors.dayOfWeek}
                  </p>
                )}

                {row.useCustomTime && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-[#C4C7C5] mb-1">
                        {tCreate('scheduleStartTimeLabel')}
                      </label>
                      <input
                        type="time"
                        value={row.startTime || '07:00'}
                        onChange={(e) => updateRow(row.localId, { startTime: e.target.value })}
                        className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1E1F20] text-xs text-gray-900 dark:text-[#E3E3E3] border-none outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-[#C4C7C5] mb-1">
                        {tCreate('scheduleEndTimeLabel')}
                      </label>
                      <input
                        type="time"
                        value={row.endTime || '09:00'}
                        onChange={(e) => updateRow(row.localId, { endTime: e.target.value })}
                        className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1E1F20] text-xs text-gray-900 dark:text-[#E3E3E3] border-none outline-none"
                      />
                      {currentRowErrors?.endTime && (
                        <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                          {currentRowErrors.endTime}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-5 relative">
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-[#C4C7C5] mb-1">
                      {tCreate('scheduleTeacherLabel')}
                    </label>
                    <div className="flex items-center gap-2 h-10 px-2.5 rounded-xl bg-white dark:bg-[#1E1F20]">
                      <TeacherAvatar
                        name={
                          row.teacherId
                            ? row.teacherDisplayName
                            : currentUser
                              ? `${currentUser.lastName ?? ''} ${currentUser.firstName ?? ''}`.trim() ||
                                currentUser.email
                              : tCreate('scheduleDefaultTeacher')
                        }
                        avatarUrl={
                          row.teacherId ? row.teacherAvatarUrl : currentUser?.avatarUrl
                        }
                      />
                      <input
                        type="text"
                        value={
                          teacherSearchRowId === row.localId
                            ? teacherQuery
                            : (row.teacherDisplayName ?? '')
                        }
                        onFocus={() => {
                          setTeacherSearchRowId(row.localId);
                          setTeacherQuery(row.teacherDisplayName ?? '');
                        }}
                        onBlur={() => {
                          window.setTimeout(() => {
                            setTeacherSearchRowId((prev) =>
                              prev === row.localId ? null : prev
                            );
                          }, 150);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setTeacherSearchRowId(null);
                          }
                        }}
                        onChange={(e) => {
                          setTeacherSearchRowId(row.localId);
                          setTeacherQuery(e.target.value);
                          if (!e.target.value.trim()) {
                            updateRow(row.localId, {
                              teacherId: undefined,
                              teacherDisplayName: undefined,
                              teacherAvatarUrl: undefined,
                            });
                          }
                        }}
                        placeholder={tCreate('scheduleDefaultTeacher')}
                        className="w-full bg-transparent text-xs text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 border-none outline-none min-w-0"
                      />
                      {row.teacherId && (
                        <button
                          type="button"
                          onClick={() => {
                            updateRow(row.localId, {
                              teacherId: undefined,
                              teacherDisplayName: undefined,
                              teacherAvatarUrl: undefined,
                            });
                            if (teacherSearchRowId === row.localId) {
                              setTeacherQuery('');
                            }
                          }}
                          className="px-1.5 text-gray-500 hover:text-gray-900 dark:hover:text-[#E3E3E3] text-sm cursor-pointer border-none bg-transparent shrink-0"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {teacherSearchRowId === row.localId && teacherQuery.trim().length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl bg-white dark:bg-[#282A2C] shadow-xl border border-slate-200 dark:border-[#3c4043] max-h-48 overflow-y-auto py-1 text-xs">
                        {isSearchingTeachers ? (
                          <div className="px-3 py-2 text-gray-500">
                            {tCreate('scheduleSearchingTeacher')}
                          </div>
                        ) : teacherResults.length === 0 ? (
                          <div className="px-3 py-2 text-gray-500">—</div>
                        ) : (
                          teacherResults.map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                updateRow(row.localId, {
                                  teacherId: u.id,
                                  teacherDisplayName: u.fullName || u.email || u.id,
                                  teacherAvatarUrl: u.avatarUrl ?? null,
                                });
                                setTeacherSearchRowId(null);
                                setTeacherQuery('');
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-[#F0F4F8] dark:hover:bg-[#333537] flex items-center gap-2.5 cursor-pointer border-none bg-transparent"
                            >
                              <TeacherAvatar name={u.fullName || u.email} avatarUrl={u.avatarUrl} />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-gray-900 dark:text-[#E3E3E3] truncate">
                                  {u.fullName}
                                </p>
                                {u.email && (
                                  <p className="text-[10px] text-gray-500 dark:text-[#8E918F] truncate">
                                    {u.email}
                                  </p>
                                )}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={row.note ?? ''}
                      onChange={(e) => updateRow(row.localId, { note: e.target.value })}
                      placeholder={tCreate('scheduleNotePlaceholder')}
                      className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1E1F20] text-xs text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 border-none outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeRow(row.localId)}
                      className="h-10 px-3 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-[#3C1919] dark:hover:bg-[#4e2020] text-[#B3261E] dark:text-[#FFB4AB] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer border-none"
                    >
                      <span className="material-symbols-outlined text-[15px]">delete</span>
                      <span className="sm:hidden">{tCreate('scheduleRemoveBtn')}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
