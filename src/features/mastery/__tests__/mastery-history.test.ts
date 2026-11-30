import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { api } from '@/lib/axios';
import { PracticeHistoryList, type HistoryQuery } from '../components/student/PracticeHistoryList';
import { practiceHistorySchema } from '../schemas/mastery.schema';
import { getPracticeHistory } from '../services/practice.service';

const row = (sessionId: string, status: string, extra: Record<string, unknown> = {}) => ({
  sessionId,
  mode: 'FIX_WRONG',
  status,
  scorePercent: null,
  questionCount: 4,
  createdAt: '2026-11-29T10:00:00+07:00',
  submittedAt: null,
  expiresAt: '2026-11-30T10:00:00+07:00',
  ...extra,
});
const PAGE = {
  items: [
    row('open', 'CREATED'),
    row('done', 'SUBMITTED', { scorePercent: 75, correctCount: 3, conceptNames: ['AVL', 'Heap'] }),
    row('old', 'EXPIRED'),
    row('gone', 'ABANDONED'),
  ],
  pageNumber: 0,
  pageSize: 20,
  totalElements: 24,
  totalPages: 2,
  last: false,
};

function render(query: Partial<HistoryQuery>, isFiltered = false, locale: 'en' | 'vi' = 'en'): string {
  const list = createElement(PracticeHistoryList, {
    query: { data: undefined, error: null, isError: false, isFetching: false, refetch: () => {}, ...query },
    isFiltered,
    mapHref: '/competency',
    onClearFilter: () => {},
    onPageChange: () => {},
  });
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages: locale === 'en' ? en : vi,
      timeZone: 'Asia/Ho_Chi_Minh',
      onError: (error) => {
        throw error;
      },
      children: list,
    })
  );
}

test('history requests a zero-based page and omits an empty status', async () => {
  const sent: unknown[] = [];
  api.defaults.adapter = async (config) => {
    sent.push(config.params);
    return { data: { status: 200, message: '', data: PAGE, timestamp: '' }, status: 200, statusText: 'OK', headers: {}, config };
  };
  await getPracticeHistory({ classId: 'k', courseId: 'c', status: null, page: 0, size: 20 });
  await getPracticeHistory({ classId: 'k', courseId: 'c', status: 'SUBMITTED', page: 1, size: 20 });
  assert.deepEqual(sent[0], { classId: 'k', courseId: 'c', page: 0, size: 20 });
  assert.deepEqual(sent[1], { classId: 'k', courseId: 'c', page: 1, size: 20, status: 'SUBMITTED' });
});

test('rows link only open and submitted sessions; names and counts are optional', () => {
  const data = practiceHistorySchema.parse(PAGE);
  for (const locale of ['en', 'vi'] as const) {
    const html = render({ data }, false, locale);
    assert.ok(html.includes('href="/competency/practice/open"'));
    assert.ok(html.includes('href="/competency/practice/done"'));
    assert.ok(!html.includes('/competency/practice/old'));
    assert.ok(!html.includes('/competency/practice/gone'));
    assert.ok(html.includes('AVL, Heap'));
    assert.ok(html.includes('75%'));
  }
  assert.ok(render({ data }).includes('3/4 correct'));
  assert.ok(render({ data }).includes('4 questions'));
  assert.ok(render({ data }).includes('Page 1 of 2'));
});

test('history has loading, error, empty and filtered states', () => {
  const empty = practiceHistorySchema.parse({ ...PAGE, items: [], totalElements: 0, totalPages: 0, last: true });
  assert.ok(render({}).includes('role="status"'));
  assert.ok(render({ isError: true }).includes('Try again'));
  assert.ok(render({ data: empty }).includes('No practice yet'));
  assert.ok(render({ data: empty }, true).includes('Clear filter'));
});
