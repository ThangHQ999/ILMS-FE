'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { CoverageDialog, type PublishChoice } from '../components/coverage/CoverageDialog';
import type { ConceptCoverage } from '../schemas/coverage.schema';
import { getConceptCoverage, type CoverageScope } from '../services/coverage.service';

interface PendingDialog {
  coverage: ConceptCoverage;
  resolve: (choice: PublishChoice) => void;
}

/**
 * Publish check (PRD §3.1): warns about untagged or unconfirmed questions but never blocks. Render
 * `dialog` once and await `allowPublish` before publishing.
 */
export function useCoverageGate() {
  const router = useRouter();
  const t = useTranslations('mastery.coverage');
  const [pending, setPending] = useState<PendingDialog | null>(null);

  async function allowPublish(scope: Partial<CoverageScope>): Promise<boolean> {
    const { classId, courseId, quizId } = scope;
    if (!classId || !courseId || !quizId) return true;
    let coverage: ConceptCoverage;
    try {
      coverage = await getConceptCoverage({ classId, courseId, quizId });
    } catch {
      toast.info(t('loadError'));
      return true;
    }
    if (coverage.unmappedQuestions.length === 0 && coverage.lowConfidence.length === 0) return true;

    const choice = await new Promise<PublishChoice>((resolve) => setPending({ coverage, resolve }));
    setPending(null);
    if (choice === 'assign') {
      router.push(`/assignments/question-bank?${new URLSearchParams({ classId, courseId })}`);
    }
    return choice === 'publish';
  }

  const dialog = pending ? <CoverageDialog coverage={pending.coverage} onChoose={pending.resolve} /> : null;
  return { allowPublish, dialog };
}
