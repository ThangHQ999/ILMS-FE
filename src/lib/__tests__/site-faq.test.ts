import assert from 'node:assert/strict';
import test from 'node:test';
import en from '../../messages/en.json';
import vi from '../../messages/vi.json';
import { FAQ_IDS, matchFaq } from '../site-faq';
import { isInternalLink } from '../site-help';

type Faq = Record<string, { q: string; a: string }>;
const texts: Faq[] = [vi.common.siteHelp.faq as Faq, en.common.siteHelp.faq as Faq];

test('every question has a prepared text in both languages', () => {
  for (const faq of texts) {
    assert.deepEqual(Object.keys(faq).sort(), [...FAQ_IDS].sort());
    for (const id of FAQ_IDS) assert.ok(faq[id].q && faq[id].a, id);
  }
});

test('each listed question finds its own answer when typed', () => {
  for (const faq of texts) {
    for (const id of FAQ_IDS) assert.equal(matchFaq(faq[id].q), id, faq[id].q);
  }
});

test('links in the prepared answers stay inside the website', () => {
  for (const faq of texts) {
    for (const id of FAQ_IDS) {
      for (const [, href] of faq[id].a.matchAll(/\]\(([^)]*)\)/g)) assert.ok(isInternalLink(href), href);
    }
  }
});

test('wording close to a listed question still matches', () => {
  assert.equal(matchFaq('cách tạo một lớp học mới'), 'createClass');
  assert.equal(matchFaq('tao mon hoc cho lop hoc'), 'createCourse');
  assert.equal(matchFaq('How can I create a new class?'), 'createClass');
});

test('questions about particular things or problems go to the assistant', () => {
  for (const question of [
    'Cho mình link khái niệm Dijkstra',
    'Tại sao mình không tạo lớp học được?',
    'Cây AVL là gì?',
    'Làm sao xóa lớp học?',
    'Làm sao xóa câu hỏi trong ngân hàng câu hỏi?',
    'Mình muốn tạo lớp học cho khóa mùa hè gồm ba mươi bạn rồi chia thành các nhóm nhỏ để làm dự án',
  ]) {
    assert.equal(matchFaq(question), null, question);
  }
});
