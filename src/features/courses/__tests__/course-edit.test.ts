import assert from 'node:assert/strict';
import test from 'node:test';
import { courseChanges, editableCourseSchema } from '../services/course-edit.service';

/** Field names of the backend's CourseResponseDTO. */
const course = editableCourseSchema.parse({
  id: 'c1', courseCode: 'X1', name: 'Name', description: null, visibility: 'PRIVATE',
  status: 'PUBLISHED', backgroundUrl: null, ownerId: 'u1',
});

test('missing texts are empty, not undefined', () => {
  assert.deepEqual([course.description, course.backgroundUrl], ['', '']);
});

test('nothing changed means nothing is sent', () => {
  assert.deepEqual(courseChanges(course, { ...course }), {});
  assert.deepEqual(courseChanges(course, { ...course, name: ' Name ' }), {});
});

test('only changed fields are sent, and the status goes on its own', () => {
  assert.deepEqual(courseChanges(course, { ...course, name: ' New ', status: 'DRAFT' }), {
    details: { name: 'New' }, status: 'DRAFT',
  });
  assert.deepEqual(courseChanges({ ...course, backgroundUrl: 'http://x/a.png' }, { ...course }), {
    details: { backgroundUrl: '' },
  });
});
