import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { VerifyEmailPageView } from '@/features/auth';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.verification');
  return buildMetadata({ title: t('pageTitle'), description: t('verifyingText'), path: '/verify-email', noIndex: true });
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailPageView />
    </Suspense>
  );
}
