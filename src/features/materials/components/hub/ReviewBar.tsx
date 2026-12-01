'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { ReviewDecision } from '../../schemas/ingestion.schema';

interface ReviewBarProps {
  blockerCount: number;
  isBusy: boolean;
  onDecide: (decision: ReviewDecision, comment: string) => void;
}

const BUTTON = 'whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50';

/** The only place on the hub where a draft is approved, rejected or sent back. */
export function ReviewBar({ blockerCount, isBusy, onDecide }: ReviewBarProps) {
  const t = useTranslations('materialsHub.review');
  const [pending, setPending] = useState<Exclude<ReviewDecision, 'APPROVED'> | null>(null);
  const [comment, setComment] = useState('');

  return (
    // The right padding keeps the approve button clear of the floating assistant.
    <div className="shrink-0 space-y-3 bg-surface-hover px-5 py-4 lg:pr-24">
      {pending && (
        <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
          {pending === 'REJECTED' ? t('rejectReason') : t('changesReason')}
          <textarea
            value={comment}
            maxLength={4000}
            rows={2}
            onChange={(event) => setComment(event.target.value)}
            className="block w-full rounded-3xl bg-surface px-4 py-2.5 text-sm font-normal text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {pending ? (
          <>
            <button type="button" className={`${BUTTON} text-muted-foreground`} onClick={() => setPending(null)}>
              {t('cancel')}
            </button>
            <button type="button" disabled={isBusy} className={`${BUTTON} bg-destructive text-destructive-foreground`} onClick={() => onDecide(pending, comment)}>
              {pending === 'REJECTED' ? t('confirmReject') : t('confirmChanges')}
            </button>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={isBusy} className={`${BUTTON} bg-surface text-foreground`} onClick={() => setPending('REJECTED')}>
                {t('reject')}
              </button>
              <button type="button" disabled={isBusy} className={`${BUTTON} bg-surface text-foreground`} onClick={() => setPending('CHANGES_REQUESTED')}>
                {t('requestChanges')}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {blockerCount > 0 && <span className="text-xs text-muted-foreground">{t('blocked', { count: blockerCount })}</span>}
              <button
                type="button"
                disabled={isBusy || blockerCount > 0}
                className={`${BUTTON} bg-primary text-primary-foreground`}
                onClick={() => onDecide('APPROVED', '')}
              >
                {isBusy ? t('sending') : t('approve')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
