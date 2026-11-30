'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/types/common';
import { classKeys } from '../constants';
import { acceptClassInvitation } from '../services/class.service';
import { AcceptInvitationCard, type InvitationError } from './AcceptInvitationCard';

const ERRORS: Record<string, InvitationError> = {
  INVITATION_NOT_FOUND: 'notFound',
  INVITATION_ALREADY_PROCESSED: 'processed',
  INVITATION_EXPIRED: 'expired',
  INVITATION_EMAIL_MISMATCH: 'emailMismatch',
  CLASS_FULL: 'classFull',
};

/** Accepting is an explicit click: opening a link from an email must not change anything by itself. */
export function AcceptInvitationView({ token, email }: { token: string; email: string }) {
  const queryClient = useQueryClient();
  const accept = useMutation({
    mutationFn: () => acceptClassInvitation(token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: classKeys.lists() }),
  });
  const code = accept.error instanceof ApiError ? accept.error.errorCode : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F0F4F9] p-4 dark:bg-[#131314]">
      <AcceptInvitationCard
        email={email}
        hasToken={Boolean(token)}
        isPending={accept.isPending}
        isAccepted={accept.isSuccess}
        error={accept.isError ? (ERRORS[code ?? ''] ?? 'generic') : null}
        onAccept={() => accept.mutate()}
      />
    </main>
  );
}
