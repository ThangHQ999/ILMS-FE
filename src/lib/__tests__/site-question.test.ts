import assert from 'node:assert/strict';
import test from 'node:test';
import { isLinkRequest } from '../site-question';

test('plain requests for a page are recognised', () => {
  for (const message of [
    'Cho mình link bài fghjkl',
    'link khái niệm Dijkstra',
    'gửi em cái link môn Hay',
    'Cho mình đường dẫn tới lớp soketi',
    'give me the link to the AVL lesson',
    'xin link',
  ]) {
    assert.equal(isLinkRequest(message), true, message);
  }
});

test('questions about the subject stay with the tutor', () => {
  for (const message of [
    'linked list là gì',
    'Data link layer trong bài này hoạt động thế nào?',
    'Đường dẫn tương đối khác đường dẫn tuyệt đối ra sao?',
    'Cho mình ví dụ về liên kết đôi',
    'em không hiểu bài này',
    'what is a link in graph theory',
  ]) {
    assert.equal(isLinkRequest(message), false, message);
  }
});
