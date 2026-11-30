import assert from 'node:assert/strict';
import test from 'node:test';
import { buildClassFormSchema } from '../schemas/class.schema';
import {
  countScheduledSessions,
  extractDateInputValue,
  findDefaultZoomRoomId,
  getTodayIsoDate,
} from '../utils/classSchedule.utils';

test('countScheduledSessions computes exact weekly session counts within range', () => {
  // 2026-12-07 is Monday, 2026-12-21 is Monday (3 Mondays)
  const count = countScheduledSessions('2026-12-07', '2026-12-21', [
    { dayOfWeek: 'MONDAY' },
    { dayOfWeek: 'WEDNESDAY' },
  ]);
  // 3 Mondays (7, 14, 21) + 2 Wednesdays (9, 16) = 5
  assert.equal(count, 5);
  assert.equal(countScheduledSessions('', '2026-12-21', [{ dayOfWeek: 'MONDAY' }]), 0);
  assert.equal(countScheduledSessions('2026-12-21', '2026-12-07', [{ dayOfWeek: 'MONDAY' }]), 0);
});

test('findDefaultZoomRoomId prefers Zoom room and extractDateInputValue strips time', () => {
  const rooms = [
    { id: 'r1', name: 'Phòng A101', type: 'PHYSICAL' },
    { id: 'r2', name: 'Phòng Zoom 01', type: 'ONLINE' },
  ];
  assert.equal(findDefaultZoomRoomId(rooms), 'r2');
  assert.equal(findDefaultZoomRoomId([{ id: 'r1', name: 'Lab 1' }]), undefined);
  assert.equal(extractDateInputValue('2026-12-01T07:00:00'), '2026-12-01');
  assert.equal(extractDateInputValue(null), '');
});

test('buildClassFormSchema blocks past start dates, endAt without startAt, and schedules without dates', () => {
  const schema = buildClassFormSchema();
  const baseValid = {
    title: 'Hệ thống phân tán',
    name: 'DS2026',
    description: '',
    academicYear: '2026-2027',
    major: 'Khoa học Máy tính',
    maxCapacity: 60,
    visibility: 'PUBLIC' as const,
    requireApproval: true,
    isCodeActive: true,
    backgroundUrl: '',
    startAt: '',
    endAt: '',
    schedules: [],
  };

  // 1. Valid without dates/schedules
  assert.equal(schema.safeParse(baseValid).success, true);

  // 2. End date without start date fails on both startAt and endAt
  const endWithoutStart = schema.safeParse({
    ...baseValid,
    endAt: '2099-05-01',
  });
  assert.equal(endWithoutStart.success, false);
  if (!endWithoutStart.success) {
    const paths = endWithoutStart.error.issues.map((i) => i.path.join('.'));
    assert.ok(paths.includes('startAt'));
    assert.ok(paths.includes('endAt'));
  }

  // 3. Past start date fails
  const pastDate = '2020-01-01';
  assert.ok(pastDate < getTodayIsoDate());
  const pastStart = schema.safeParse({
    ...baseValid,
    startAt: pastDate,
  });
  assert.equal(pastStart.success, false);
  if (!pastStart.success) {
    assert.ok(
      pastStart.error.issues.some((i) => i.message === 'classes.validation.startDateInPast')
    );
  }

  // 4. Schedules without dates fail
  const scheduleNoDates = schema.safeParse({
    ...baseValid,
    schedules: [
      {
        localId: 'row-1',
        dayOfWeek: 'MONDAY' as const,
        useCustomTime: true,
        startTime: '07:00',
        endTime: '09:00',
      },
    ],
  });
  assert.equal(scheduleNoDates.success, false);
  if (!scheduleNoDates.success) {
    const msgs = scheduleNoDates.error.issues.map((i) => i.message);
    assert.ok(msgs.includes('classes.validation.scheduleRequiresStartDate'));
    assert.ok(msgs.includes('classes.validation.scheduleRequiresEndDate'));
  }
});
