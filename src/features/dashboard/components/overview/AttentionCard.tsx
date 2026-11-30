'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { Attention } from '../../schemas/overview.schema';
import { Block, LINK_CLASS, type BlockState } from './Block';

export function AttentionCard({ attention, ...state }: BlockState & { attention: Attention | undefined }) {
  const t = useTranslations('dashboard.overview');
  const items = attention?.items ?? [];

  return (
    <Block {...state} id="dashboard-attention" title={t('attentionTitle')} emptyText={items.length === 0 ? t('attentionEmpty') : null}>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={`${item.classId}-${item.courseId}`} className="space-y-1 rounded-2xl bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 break-words font-medium">
                {item.className} · {item.courseName}
              </p>
              <Link className={`${LINK_CLASS} text-sm`} href={`/classes/${item.classId}`}>
                {t('open')}
              </Link>
            </div>
            {item.atRiskStudents > 0 && <p className="text-sm">{t('atRisk', { count: item.atRiskStudents })}</p>}
            <ul className="text-xs text-muted-foreground">
              {item.weakConcepts.map((concept) => (
                <li key={concept.conceptId} className="break-words">
                  {t('weakConcept', {
                    name: concept.conceptName,
                    below: concept.studentsBelow,
                    total: concept.assessedStudents,
                  })}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {attention?.truncated && <p className="text-xs text-muted-foreground">{t('attentionTruncated')}</p>}
    </Block>
  );
}
