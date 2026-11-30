'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';

export interface AnswerHistoryItem {
  key: string;
  title: string;
  preview?: string | null;
  source?: 'QUIZ' | 'EXAM' | null;
  difficulty?: string | null;
  submittedAt: string;
  correct: boolean;
}

const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;

export function AnswerHistory({ items }: { items: AnswerHistoryItem[] }) {
  const t = useTranslations('mastery.drawer');
  const format = useMasteryFormat();
  const newestFirst = [...items].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  return (
    <ul className="space-y-2">
      {newestFirst.map((item) => {
        const difficulty = DIFFICULTIES.find((value) => value === item.difficulty);
        return (
          <li key={item.key} className="flex gap-3 rounded-2xl bg-background p-3 text-sm">
            <span
              aria-hidden="true"
              className={`material-symbols-outlined shrink-0 !text-[18px] ${item.correct ? 'text-on-success-container' : 'text-destructive-foreground'}`}
            >
              {item.correct ? 'check_circle' : 'cancel'}
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">{item.title}</p>
              {item.preview && <p className="break-words text-muted-foreground">{item.preview}</p>}
              <p className="text-xs text-muted-foreground">
                {[
                  t(item.correct ? 'correct' : 'incorrect'),
                  item.source ? t(`source${item.source}`) : null,
                  difficulty ? t(`difficulty${difficulty}`) : null,
                  format.dateTime(item.submittedAt),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
