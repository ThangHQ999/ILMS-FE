import assert from 'node:assert/strict';
import test from 'node:test';
import { isInternalLink, siteHelpSchema, siteLinkIcon } from '../site-help';

test('only addresses inside the website can be followed from an answer', () => {
  for (const good of ['/dashboard', '/courses/1?tab=syllabus']) assert.ok(isInternalLink(good), good);
  for (const bad of [undefined, '', 'https://example.com', '//example.com', '/\\example.com', 'javascript:alert(1)', 'courses/1']) {
    assert.ok(!isInternalLink(bad), String(bad));
  }
});

test('the answer of the server is read', () => {
  assert.equal(siteHelpSchema.parse({ intent: 'HOW_TO', answer: 'x' }).answer, 'x');
});

test('a link shows what kind of page it opens', () => {
  assert.equal(siteLinkIcon('/courses/a/lessons/b'), 'menu_book');
  assert.equal(siteLinkIcon('/courses/a?tab=syllabus'), 'auto_stories');
  assert.equal(siteLinkIcon('/knowledge-graph?courseId=a'), 'hub');
  assert.equal(siteLinkIcon('/settings'), 'open_in_new');
});
