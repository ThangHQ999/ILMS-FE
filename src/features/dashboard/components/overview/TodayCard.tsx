'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { TodaySession } from '../../schemas/overview.schema';
import { Block, LINK_CLASS, type BlockState } from './Block';

interface TodayCardProps extends BlockState {
  sessions: TodaySession[];
  isTeaching: boolean;
}

export function TodayCard({ sessions, isTeaching, ...state }: TodayCardProps) {
  const t = useTranslations('dashboard.overview');
  const timeOf = (item: TodaySession) => {
    if (item.startTime) {
      return [item.startTime, item.endTime].flatMap((value) => (value ? [value.slice(0, 5)] : [])).join(' - ');
    }
    return item.startShift ? t('shifts', { from: item.startShift, to: item.endShift ?? item.startShift }) : '';
  };

  return (
    <Block
      {...state}
      id="dashboard-today"
      title={t(isTeaching ? 'todayTeaching' : 'todayLearning')}
      action={
        <Link className={`${LINK_CLASS} text-sm`} href="/timetable">
          {t('timetable')}
        </Link>
      }
      emptyText={sessions.length === 0 ? t('noSessions') : null}
    >
      <ul className="space-y-2">
        {sessions.map((item, index) => (
          <li key={item.lessonSessionId ?? item.id ?? `${item.classId}-${index}`} className="rounded-2xl bg-background p-3">
            <p className="text-xs font-semibold text-muted-foreground">
              {[timeOf(item), item.roomName].filter(Boolean).join(' · ')}
            </p>
            <p className="break-words font-medium">{item.courseName || item.className}</p>
            <p className="break-words text-xs text-muted-foreground">{item.className}</p>
            {isTeaching && (
              <Link className={`${LINK_CLASS} text-sm`} href={`/lesson-sessions?classId=${item.classId}`}>
                {t('takeAttendance')}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Block>
  );
}
