/** Server-renders the member card: only supplied data may appear. It does not verify interaction. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { StudentDetailCard, type StudentDetailCardProps } from '../components/detail/StudentDetailDrawer';

const BASE: StudentDetailCardProps = {
  student: {
    id: 'u1',
    name: 'An Nguyen',
    email: 'an@ilms.test',
    role: 'STUDENT',
    status: 'APPROVED',
    avatar: 'AN',
    joinedAt: '2026-11-26T02:20:40.747357',
  },
  classCode: 'C1',
  canManage: true,
  onClose: () => {},
  onUnenroll: () => {},
  scores: { data: null, isError: false, retry: () => {} },
};

function render(props: Partial<StudentDetailCardProps>, locale: 'en' | 'vi' = 'en'): string {
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages: locale === 'en' ? en : vi,
      timeZone: 'Asia/Ho_Chi_Minh',
      onError: (error) => {
        throw error;
      },
      children: createElement(StudentDetailCard, { ...BASE, ...props }),
    })
  );
}

test('shows the real details in both languages and no invented ones', () => {
  const html = render({}, 'vi');
  assert.ok(html.includes('an@ilms.test') && html.includes('26/11/2026'));
  assert.ok(html.includes(vi.classes.detail.studentDrawer.noScores));
  assert.ok(!html.includes('2026-11-26T') && !html.includes('B21DCCN512') && !html.includes('8.5'));
  assert.ok(render({}).includes(en.classes.detail.studentDrawer.contactHeading));
});

test('lists entered scores and leaves missing ones blank', () => {
  const html = render({
    scores: { data: { attendanceScore: 9, midtermScore: 7.25, finalScore: null }, isError: false, retry: () => {} },
  });
  assert.ok(html.includes('>9<') && html.includes('>7.25<') && html.includes('>—<'));
});

test('a viewer without management rights cannot remove anyone, and the owner cannot be removed', () => {
  const label = en.classes.detail.studentDrawer.removeFromClass;
  assert.ok(render({}).includes(label));
  assert.ok(!render({ canManage: false, scores: null }).includes(label));
  assert.ok(!render({ student: { ...BASE.student, role: 'OWNER' }, scores: null }).includes(label));
});
