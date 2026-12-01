/** Payloads use the field names of the backend DTOs in `dto/lesson`. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { lessonConceptsSchema } from '../../courses/services/lesson-concept.service';
import { conceptLessonSchema } from '../services/concept-lesson.service';

test('the lesson to open and the case with no lesson are both read', () => {
  const found = conceptLessonSchema.parse({ lessonId: 'l1', lessonTitle: 'AVL', total: 3, completed: 1 });
  assert.equal(found.lessonId, 'l1');
  // The server drops or nulls the id when no lesson teaches the concept.
  assert.equal(conceptLessonSchema.parse({ total: 0, completed: 0 }).lessonId, null);
  assert.equal(conceptLessonSchema.parse({ lessonId: null, lessonTitle: null, total: 0, completed: 0 }).lessonTitle, null);
});

test('a link to a concept that left the graph keeps its code', () => {
  const read = lessonConceptsSchema.parse({
    lessonId: 'l1', courseId: 'c1', canEdit: true, concepts: [{ code: 'gone', label: null }],
  });
  assert.deepEqual(read.concepts, [{ code: 'gone', label: null }]);
});
