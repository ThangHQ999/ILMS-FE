/**
 * Server-renders the monitor with the real message files: catches missing keys and checks that nothing
 * is shown when there is no data. It does not verify layout or interaction.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { ProctoringBoard, type ProctoringBoardProps } from '../components/teacher/ProctoringBoard';

const noop = () => {};
const NOW = Date.parse('2026-11-30T10:00:00+07:00');

const BASE: ProctoringBoardProps = {
  classes: [{ id: 'c1', name: 'Class A' }],
  quizzes: [],
  classId: 'c1',
  quizId: '',
  selectClass: noop,
  selectQuiz: noop,
  attempts: null,
  updatedAt: 0,
  isLoading: false,
  isRefreshing: false,
  isError: false,
  refresh: noop,
  now: NOW,
};

function render(props: Partial<ProctoringBoardProps>, locale: 'en' | 'vi' = 'en'): string {
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages: locale === 'en' ? en : vi,
      timeZone: 'Asia/Ho_Chi_Minh',
      onError: (error) => {
        throw error;
      },
      children: createElement(ProctoringBoard, { ...BASE, ...props }),
    })
  );
}

test('empty and error states show no table and no counts', () => {
  assert.ok(render({}).includes(en.proctoring.noQuiz));
  assert.ok(render({ classes: [] }, 'vi').includes(vi.proctoring.noClass));
  const failed = render({ isError: true });
  assert.ok(failed.includes(en.proctoring.error));
  assert.ok(!failed.includes('<table'));
  assert.ok(!failed.includes(en.proctoring.noQuiz));
});

test('attempts are listed with their status, remaining time and score', () => {
  const html = render({
    attempts: {
      total: 2,
      items: [
        {
          attemptId: 'a1',
          studentName: 'Student One',
          status: 'IN_PROGRESS',
          startTime: '2026-11-30T09:50:00',
          expiresAt: '2026-11-30T10:20:00',
        },
        { attemptId: 'a2', studentName: 'Student Two', status: 'SUBMITTED', score: 8, maxScore: 10 },
      ],
    },
    quizzes: [{ id: 'q1', title: 'Quiz 1' }] as ProctoringBoardProps['quizzes'],
    quizId: 'q1',
  });

  assert.ok(html.includes('Student One') && html.includes('Student Two'));
  assert.ok(html.includes('20 min'));
  assert.ok(html.includes('8 / 10'));
});
