import assert from 'node:assert/strict';
import test from 'node:test';
import { classItemSchema } from '../schemas/class.schema';
import { classOverviewResponseSchema } from '../schemas/class-detail.schema';

test('classItemSchema accepts null fields from Jackson ClassResponseDTO', () => {
  const parsed = classItemSchema.parse({
    id: '11111111-1111-1111-1111-111111111111',
    classCode: null,
    code: null,
    className: null,
    name: 'SE101',
    title: 'Software Engineering',
    description: null,
    academicYear: null,
    semester: null,
    major: null,
    maxCapacity: null,
    enrolledCount: 12,
    studentsCount: null,
    totalStudents: null,
    numberOfStudents: null,
    status: 'ACTIVE',
    visibility: 'PUBLIC',
    requireApproval: null,
    isCodeActive: null,
    isCodeClosed: null,
    teachingRole: 'STUDENT',
    memberStatus: 'PENDING',
    instructor: null,
    ownerId: null,
    schedule: null,
    stats: null,
    isArchived: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
  });

  assert.equal(parsed.id, '11111111-1111-1111-1111-111111111111');
  assert.equal(parsed.maxStudents, 60);
  assert.equal(parsed.enrolledCount, 12);
  assert.equal(parsed.stats, undefined);
  assert.equal(parsed.isArchived, undefined);
  assert.equal(parsed.memberStatus, 'PENDING');
});

test('classOverviewResponseSchema parses ClassOverviewResponseDTO when classInfo.stats and isArchived are null', () => {
  const parsed = classOverviewResponseSchema.parse({
    classInfo: {
      id: '22222222-2222-2222-2222-222222222222',
      classCode: 'D42DBDD9',
      name: 'SE01',
      title: 'Lớp Công nghệ phần mềm 01',
      description: '',
      academicYear: '2026-2027',
      semester: '2026-2027',
      major: 'Khoa học Máy tính',
      maxCapacity: 60,
      enrolledCount: 5,
      status: 'ACTIVE',
      visibility: 'PUBLIC',
      requireApproval: true,
      isCodeActive: true,
      isCodeClosed: false,
      teachingRole: 'OWNER',
      memberStatus: null,
      ownerId: '33333333-3333-3333-3333-333333333333',
      instructor: {
        id: '33333333-3333-3333-3333-333333333333',
        fullName: 'Giảng viên A',
        email: 'gv@example.com',
        avatarUrl: null,
      },
      thumbnailUrl: null,
      backgroundUrl: null,
      startAt: null,
      endAt: null,
      createdAt: '2026-12-01T10:00:00',
      updatedAt: '2026-12-01T10:00:00',
      isArchived: null,
      generatedSessionsCount: null,
      skippedScheduleConflicts: null,
      stats: null,
    },
    stats: {
      coursesCount: 2,
      studentsCount: 5,
      teachersCount: 1,
    },
    viewer: {
      role: 'OWNER',
      canReadAnnouncements: true,
      canPostAnnouncements: true,
      canManageSessions: true,
    },
    announcements: [],
    upcomingSessions: [],
    recentSession: null,
    sessionsCount: 0,
  });

  assert.equal(parsed.classInfo.id, '22222222-2222-2222-2222-222222222222');
  assert.equal(parsed.classInfo.stats, undefined);
  assert.equal(parsed.classInfo.isArchived, undefined);
  assert.equal(parsed.stats.studentsCount, 5);
});
