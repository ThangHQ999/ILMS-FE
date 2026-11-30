import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import {
  WeeklyTimetableData,
  SwapRoomFormValues,
  TimetableSession,
  DaySchedule,
  RawLessonSessionResponse,
  CreateLessonSessionRequest,
} from '../types';

function padZero(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateIso(d: Date = new Date()): string {
  return `${d.getFullYear()}-${padZero(d.getMonth() + 1)}-${padZero(d.getDate())}`;
}

export function formatDateSlash(d: Date): string {
  return `${padZero(d.getDate())}/${padZero(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatDateShort(d: Date): string {
  return `${padZero(d.getDate())}/${padZero(d.getMonth() + 1)}`;
}

/**
 * Returns the Monday (00:00:00) of the week for any given date.
 */
export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 is Sunday, 1 is Monday ...
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Calculates current semester week number dynamically from current calendar date.
 */
export function getCurrentWeekNumber(): number {
  const now = new Date();
  const currentYear = now.getFullYear();
  // Semester 1 starts around September 1st
  const semesterStart = new Date(currentYear, 8, 1);
  const mondaySemesterStart = getMondayOfWeek(semesterStart);
  const diffMs = now.getTime() - mondaySemesterStart.getTime();
  const diffWeeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1;
  return Math.max(1, Math.min(20, diffWeeks));
}

/**
 * Calculates Monday for a given weekNumber in the current semester.
 */
export function getWeekStartDate(weekNumber: number): Date {
  const now = new Date();
  const currentWeek = getCurrentWeekNumber();
  const currentMonday = getMondayOfWeek(now);
  const diffWeeks = weekNumber - currentWeek;
  const target = new Date(currentMonday);
  target.setDate(target.getDate() + diffWeeks * 7);
  return target;
}

/**
 * Maps raw backend LessonSessionResponseDTO to UI TimetableSession shape.
 */
export function mapRawSessionToTimetableSession(
  raw: RawLessonSessionResponse,
  fallbackDayOfWeek = 1
): TimetableSession {
  const id = raw.lessonSessionId || raw.id || raw.sessionId || `SES-${Date.now()}`;
  const courseName =
    raw.courseName ||
    raw.subjectTitle ||
    raw.courseCode ||
    'Môn học';
  const className = raw.className || raw.classCode || raw.classId || 'Lớp học';
  const room = raw.roomName || (raw.roomId ? `Phòng ${raw.roomId}` : 'Chưa xếp phòng');
  const roomShort = room.replace(/^phòng\s*/i, '').trim();

  const startShift = raw.startShift && raw.startShift >= 1 ? raw.startShift : 1;
  const endShift = raw.endShift && raw.endShift >= startShift ? raw.endShift : Math.min(12, startShift + 2);
  const startTime = raw.startTime || '07:00:00';
  const endTime = raw.endTime || '09:35:00';

  let dayOfWeek = fallbackDayOfWeek;
  if (raw.sessionDate) {
    const parts = raw.sessionDate.split('-');
    if (parts.length === 3) {
      const parsedDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      dayOfWeek = parsedDate.getDay();
    }
  }

  const combinedSearch = `${courseName} ${className} ${raw.note || ''}`.toLowerCase();
  const sessionType: 'theory' | 'lab' | 'exam' =
    combinedSearch.includes('lab') || combinedSearch.includes('thực hành')
      ? 'lab'
      : combinedSearch.includes('thi') || combinedSearch.includes('kiểm tra') || combinedSearch.includes('exam')
        ? 'exam'
        : 'theory';

  const statusStr = (raw.status || '').toUpperCase();
  const status: 'COMPLETED' | 'IN_PROGRESS' | 'SCHEDULED' =
    statusStr === 'COMPLETED'
      ? 'COMPLETED'
      : statusStr === 'IN_PROGRESS'
        ? 'IN_PROGRESS'
        : 'SCHEDULED';

  return {
    lessonSessionId: id,
    classId: raw.classId,
    className: `${courseName} (${className})`,
    sessionDate: raw.sessionDate,
    startTime,
    endTime,
    roomName: room,
    roomShort: roomShort || room,
    note: raw.note || undefined,
    studentsCount: raw.studentsCount ?? raw.totalStudents ?? 0,
    status,
    sessionType,
    tag: raw.note?.includes('Kiểm tra') ? 'Kiểm tra' : undefined,
    tagType: sessionType === 'exam' ? 'exam' : undefined,
    actionType: status === 'IN_PROGRESS' ? 'attendance_now' : 'detail',
    dayOfWeek,
    startShift,
    endShift,
  };
}

type SessionsBody = ApiResponse<RawLessonSessionResponse[]> | RawLessonSessionResponse[];

function readSessions(body: SessionsBody): RawLessonSessionResponse[] {
  const items = Array.isArray(body) ? body : body?.data;
  if (!Array.isArray(items)) throw new Error('Invalid timetable response');
  return items;
}

/**
 * Fetch personal timetable for current user (Teacher or Student).
 * Endpoint: GET /api/v1/users/me/timetable
 */
export async function fetchMyTimetable(params?: {
  startDate?: string;
  endDate?: string;
  classId?: string;
  courseId?: string;
}): Promise<RawLessonSessionResponse[]> {
  const { data } = await api.get<SessionsBody>('/users/me/timetable', { params });
  return readSessions(data);
}

/**
 * Fetch lesson sessions for a specific class.
 * Endpoint: GET /api/v1/classes/{classId}/lesson-sessions
 */
export async function fetchClassLessonSessions(
  classId: string,
  params?: { startDate?: string; endDate?: string; courseId?: string }
): Promise<RawLessonSessionResponse[]> {
  const { data } = await api.get<SessionsBody>(`/classes/${classId}/lesson-sessions`, { params });
  return readSessions(data);
}

/**
 * Create a new lesson session for a class.
 * Endpoint: POST /api/v1/classes/{classId}/lesson-sessions
 */
export async function createLessonSession(
  classId: string,
  payload: CreateLessonSessionRequest
): Promise<RawLessonSessionResponse> {
  // A conflict or any other refusal reaches the caller with the server's own message.
  const { data } = await api.post<ApiResponse<RawLessonSessionResponse>>(
    `/classes/${classId}/lesson-sessions`,
    payload
  );
  return data.data;
}

/** Rooms that actually exist; the server rejects any other room id. */
export async function getTimetableRooms(): Promise<{ id: string; name: string }[]> {
  const { data } = await api.get<ApiResponse<Array<Record<string, unknown>>>>('/rooms');
  return data.data.flatMap((room) => {
    const id = String(room.id ?? room.roomId ?? '');
    return id ? [{ id, name: String(room.name ?? room.roomName ?? id) }] : [];
  });
}

/**
 * Fetch and construct WeeklyTimetableData for a given week and optional filters.
 */
export async function getWeeklyTimetable(
  weekNumber: number,
  filters?: { classId?: string; courseId?: string }
): Promise<WeeklyTimetableData> {
  const weekStartDate = getWeekStartDate(weekNumber);
  const daysInfo = [
    { dayOfWeek: 1, dayNameKey: 'monday' },
    { dayOfWeek: 2, dayNameKey: 'tuesday' },
    { dayOfWeek: 3, dayNameKey: 'wednesday' },
    { dayOfWeek: 4, dayNameKey: 'thursday' },
    { dayOfWeek: 5, dayNameKey: 'friday' },
    { dayOfWeek: 6, dayNameKey: 'saturday' },
    { dayOfWeek: 0, dayNameKey: 'sunday' },
  ];

  const todayIso = formatDateIso(new Date());

  const dayDates = daysInfo.map((info, idx) => {
    const d = new Date(weekStartDate);
    d.setDate(d.getDate() + idx);
    const fullDate = formatDateIso(d);
    const dateString = formatDateShort(d);
    return {
      ...info,
      dateObj: d,
      fullDate,
      dateString,
      isToday: fullDate === todayIso,
    };
  });

  const startDateIso = dayDates[0].fullDate;
  const endDateIso = dayDates[6].fullDate;
  const startDateSlash = formatDateSlash(dayDates[0].dateObj);
  const endDateSlash = formatDateSlash(dayDates[6].dateObj);

  // 1. Call real backend API GET /api/v1/users/me/timetable
  let rawApiSessions: RawLessonSessionResponse[] = [];
  if (filters?.classId) {
    rawApiSessions = await fetchClassLessonSessions(filters.classId, {
      startDate: startDateIso,
      endDate: endDateIso,
      courseId: filters.courseId,
    });
  } else {
    rawApiSessions = await fetchMyTimetable({
      startDate: startDateIso,
      endDate: endDateIso,
      classId: filters?.classId,
      courseId: filters?.courseId,
    });
  }

  const mappedSessions: TimetableSession[] = rawApiSessions.map((raw, idx) =>
    mapRawSessionToTimetableSession(raw, (idx % 6) + 1)
  );

  const days: DaySchedule[] = dayDates.map((day) => ({
    dayOfWeek: day.dayOfWeek,
    dayNameKey: day.dayNameKey,
    dateString: day.dateString,
    fullDate: day.fullDate,
    isToday: day.isToday,
    sessions: mappedSessions.filter((s) => {
      if (s.sessionDate) {
        return s.sessionDate === day.fullDate;
      }
      return s.dayOfWeek === day.dayOfWeek;
    }),
  }));

  const totalSessions = mappedSessions.length;
  const totalPeriods = mappedSessions.reduce(
    (sum, s) => sum + ((s.endShift || 3) - (s.startShift || 1) + 1),
    0
  );
  const labSessions = mappedSessions.filter((s) => s.sessionType === 'lab').length;

  return {
    weekNumber,
    startDate: startDateSlash,
    endDate: endDateSlash,
    kpis: {
      totalSessions,
      totalPeriods,
      labSessions,
    },
    days,
  };
}

export async function submitSwapRoomRequest(_payload: SwapRoomFormValues): Promise<{ success: boolean }> {
  return { success: true };
}
