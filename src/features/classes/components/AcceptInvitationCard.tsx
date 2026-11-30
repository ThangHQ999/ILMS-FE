'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

export type InvitationError = 'notFound' | 'processed' | 'expired' | 'emailMismatch' | 'classFull' | 'generic';

export interface AcceptInvitationCardProps {
  email: string;
  hasToken: boolean;
  isPending: boolean;
  isAccepted: boolean;
  error: InvitationError | null;
  onAccept: () => void;
}

const BUTTON = 'inline-flex justify-center rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50';
const PRIMARY = `${BUTTON} bg-[#0B57D0] text-white dark:bg-[#A8C7FA] dark:text-[#062E6F]`;

export function AcceptInvitationCard(props: AcceptInvitationCardProps) {
  const t = useTranslations('classInvitation');
  // Retrying cannot help these; only a free seat or a transient failure can change the outcome.
  const canRetry = props.error === null || props.error === 'classFull' || props.error === 'generic';

  return (
    <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-center dark:border-[#282A2C] dark:bg-[#1E1F20]">
      <h1 className="text-xl font-semibold text-slate-900 dark:text-white">{t('title')}</h1>

      {!props.hasToken ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {t('missingToken')}
        </p>
      ) : props.isAccepted ? (
        <p role="status" className="text-sm text-slate-700 dark:text-[#C4C7C5]">
          {t('accepted')}
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-700 dark:text-[#C4C7C5]">{t('description', { email: props.email })}</p>
          {props.error && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {t(`errors.${props.error}`)}
            </p>
          )}
          {canRetry && (
            <button type="button" className={PRIMARY} disabled={props.isPending} onClick={props.onAccept}>
              {props.isPending ? t('accepting') : t('accept')}
            </button>
          )}
        </>
      )}

      <p>
        <Link href="/classes" className="text-sm text-[#0B57D0] underline dark:text-[#A8C7FA]">
          {t('toClasses')}
        </Link>
      </p>
    </div>
  );
}
