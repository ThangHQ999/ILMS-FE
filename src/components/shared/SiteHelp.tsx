'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { SiteHelpAnswer } from '@/components/shared/SiteHelpAnswer';
import { FAQ_IDS, matchFaq, type FaqId } from '@/lib/site-faq';
import { askSiteHelp } from '@/lib/site-help';
import { ApiError } from '@/types/common';

interface Turn {
  id: number;
  question: string;
  answer?: string;
  error?: string;
  /** Answered from a prepared text, without calling the model. */
  isPrepared?: boolean;
}

// Kept in memory only, so following a link and coming back does not lose the answers, and another account on
// the same browser never sees them.
let remembered: { userId: string; turns: Turn[] } = { userId: '', turns: [] };

/** Answers "what can this website do and where is it". */
export function SiteHelpChat({ userId }: { userId: string }) {
  const t = useTranslations('common.siteHelp');
  const [turns, setTurns] = useState<Turn[]>(() =>
    // A question left unanswered when the page was closed is dropped rather than shown as loading for ever.
    remembered.userId === userId ? remembered.turns.filter((turn) => turn.answer || turn.error) : [],
  );
  const [message, setMessage] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const locale = useLocale();
  const nextId = useRef(Math.max(0, ...turns.map((turn) => turn.id)) + 1);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    remembered = { userId, turns };
  }, [userId, turns]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [turns]);

  // The texts hold Markdown, so they are read raw rather than formatted as messages.
  const prepared = (faqId: FaqId) => ({
    question: t.raw(`faq.${faqId}.q`) as string,
    answer: t.raw(`faq.${faqId}.a`) as string,
  });

  const answerPrepared = (faqId: FaqId, question = prepared(faqId).question) => {
    const id = nextId.current++;
    setTurns((all) => [...all, { id, question, answer: prepared(faqId).answer, isPrepared: true }]);
    setMessage('');
    setIsFaqOpen(false);
  };

  /** @param isForced ask the model even when a prepared answer would fit */
  const ask = async (text: string, isForced = false) => {
    const question = text.trim();
    if (!question || isAsking) return;
    const known = isForced ? null : matchFaq(question);
    if (known) {
      answerPrepared(known, question);
      return;
    }
    const id = nextId.current++;
    setTurns((all) => [...all, { id, question }]);
    setMessage('');
    setIsFaqOpen(false);
    setIsAsking(true);
    const finish = (patch: Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
    try {
      const result = await askSiteHelp({ message: question, page: '/help', locale });
      finish({ answer: result.answer });
    } catch (error) {
      const code = error instanceof ApiError ? error.errorCode : undefined;
      finish({ error: t(code === 'SITE_ASSISTANT_RATE_LIMITED' ? 'tooMany' : 'failed') });
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <section aria-label={t('title')} className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-surface shadow-sm dark:shadow-none">
      <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {turns.map((turn) => (
          <div key={turn.id} className="space-y-2">
            <p className="ml-8 rounded-2xl bg-primary-container px-4 py-2 text-sm text-primary-on-container">{turn.question}</p>
            {turn.error ? (
              <p role="alert" className="rounded-2xl bg-destructive px-4 py-2 text-sm text-destructive-foreground">
                {turn.error}{' '}
                <button type="button" className="font-semibold underline" onClick={() => void ask(turn.question, true)}>{t('retry')}</button>
              </p>
            ) : turn.answer ? (
              <div className="mr-4 space-y-2 rounded-2xl bg-background px-4 py-3 text-sm leading-relaxed">
                <SiteHelpAnswer markdown={turn.answer} />
                {turn.isPrepared && (
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{t('prepared')}</span>
                    <button
                      type="button"
                      disabled={isAsking}
                      className="font-semibold underline disabled:opacity-50"
                      onClick={() => void ask(turn.question, true)}
                    >
                      {t('askAi')}
                    </button>
                  </p>
                )}
              </div>
            ) : (
              <p role="status" className="text-sm text-muted-foreground">{t('thinking')}</p>
            )}
          </div>
        ))}

        {turns.length === 0 || isFaqOpen ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold">{t('faqTitle')}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {FAQ_IDS.map((faqId) => (
                <li key={faqId}>
                  <button
                    type="button"
                    onClick={() => answerPrepared(faqId)}
                    className="h-full w-full rounded-2xl bg-background px-4 py-3 text-left text-sm hover:bg-surface-hover"
                  >
                    {prepared(faqId).question}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <button type="button" className="text-xs font-semibold underline" onClick={() => setIsFaqOpen(true)}>
            {t('showFaq')}
          </button>
        )}
        <div ref={end} />
      </div>

      <form
        className="flex gap-2 bg-background p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(message);
        }}
      >
        <input
          value={message}
          maxLength={2000}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t('placeholder')}
          aria-label={t('placeholder')}
          className="min-w-0 flex-1 rounded-full bg-surface px-4 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={isAsking || !message.trim()}
          className="rounded-full bg-primary-container px-4 py-2 text-sm font-bold text-primary-on-container disabled:opacity-50"
        >
          {t('send')}
        </button>
      </form>
    </section>
  );
}
