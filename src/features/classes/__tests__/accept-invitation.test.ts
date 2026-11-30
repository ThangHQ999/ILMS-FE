/** Server-renders the invitation card with the real message files. It does not verify interaction. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { AcceptInvitationCard, type AcceptInvitationCardProps } from '../components/AcceptInvitationCard';

const BASE: AcceptInvitationCardProps = {
  email: 'student@ilms.test',
  hasToken: true,
  isPending: false,
  isAccepted: false,
  error: null,
  onAccept: () => {},
};

function render(props: Partial<AcceptInvitationCardProps>, locale: 'en' | 'vi' = 'en'): string {
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages: locale === 'en' ? en : vi,
      timeZone: 'Asia/Ho_Chi_Minh',
      onError: (error) => {
        throw error;
      },
      children: createElement(AcceptInvitationCard, { ...BASE, ...props }),
    })
  );
}

test('offers to accept and names the signed-in account', () => {
  const html = render({}, 'vi');
  assert.ok(html.includes('student@ilms.test'));
  assert.ok(html.includes(vi.classInvitation.accept));
});

test('retry is offered only when it can change the outcome', () => {
  assert.ok(render({ error: 'classFull' }).includes('<button'));
  assert.ok(!render({ error: 'expired' }).includes('<button'));
  assert.ok(!render({ isAccepted: true }).includes('<button'));
  assert.ok(!render({ hasToken: false }).includes('<button'));
});
