import assert from 'node:assert/strict';
import { test } from 'node:test';
import en from '../../../messages/en.json';
import vi from '../../../messages/vi.json';
import {
  activityHref,
  availableViews,
  groupClasses,
  internalPath,
  resolveView,
  sessionsForClasses,
  toLocalDate,
} from '../utils/overview';

const classes = [
  { id: 'a', teachingRole: 'STUDENT' },
  { id: 'b', teachingRole: 'OWNER' },
  { id: 'c' },
  { id: 'd', teachingRole: 'TEACHER', status: 'ARCHIVED' },
];

test('groups classes by the role held in each class and skips archived ones', () => {
  const groups = groupClasses(classes);
  assert.deepEqual(groups.learning.map((item) => item.id), ['a', 'c']);
  assert.deepEqual(groups.teaching.map((item) => item.id), ['b']);
  assert.deepEqual(availableViews(groups), ['learning', 'teaching']);
});

test('falls back to an available view', () => {
  assert.equal(resolveView('teaching', ['learning']), 'learning');
  assert.equal(resolveView(null, ['teaching']), 'teaching');
  assert.equal(resolveView('teaching', ['learning', 'teaching']), 'teaching');
});

test('keeps only sessions of the shown classes, in time order', () => {
  const sessions = [
    { classId: 'a', sessionDate: '2026-01-01', startTime: '13:00:00' },
    { classId: 'b', sessionDate: '2026-01-01', startTime: '07:00:00' },
    { classId: 'a', sessionDate: '2026-01-01', startTime: '07:30:00' },
  ];
  assert.deepEqual(
    sessionsForClasses(sessions, [classes[0]]).map((item) => item.startTime),
    ['07:30:00', '13:00:00']
  );
});

test('formats the local calendar date', () => {
  assert.equal(toLocalDate(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
});

test('follows only in-app notification links', () => {
  assert.equal(internalPath('/classes/1'), '/classes/1');
  assert.equal(internalPath('//evil.example'), null);
  assert.equal(internalPath('/\\evil.example'), null);
  assert.equal(internalPath('https://evil.example'), null);
  assert.equal(internalPath(null), null);
});

test('dashboard overview messages are symmetric', () => {
  assert.deepEqual(Object.keys(vi.dashboard.overview).sort(), Object.keys(en.dashboard.overview).sort());
});

test('links each activity type to its own screen', () => {
  const item = { classId: 'c', deliveryId: 'd', courseId: 'x' };
  assert.equal(activityHref({ ...item, type: 'ASSIGNMENT' }), '/classes/c/assignments/d');
  assert.equal(activityHref({ ...item, type: 'EXAM' }), '/classes/c/assessments/d/play?type=exam&courseId=x');
});
