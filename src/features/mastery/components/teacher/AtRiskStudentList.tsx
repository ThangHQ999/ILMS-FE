'use client';

import { useTranslations } from 'next-intl';
import { useMasteryFormat } from '../../hooks/useMasteryFormat';
import type { AtRiskStudent } from '../../schemas/mastery.schema';
import { initials } from '../../utils/mastery-matrix';
import { SECONDARY_ACTION_CLASS } from '../shared/MasteryStates';

interface AtRiskStudentListProps {
  students: AtRiskStudent[];
  onSelect: (student: AtRiskStudent) => void;
}

export function AtRiskStudentList({ students, onSelect }: AtRiskStudentListProps) {
  const t = useTranslations('mastery.gaps');
  const format = useMasteryFormat();

  return (
    <section aria-labelledby="mastery-risk-title" className="space-y-4 rounded-3xl bg-surface p-6 shadow-sm dark:shadow-none">
      <header>
        <h3 id="mastery-risk-title" className="text-base font-semibold">
          {t('riskTitle')}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">{t('riskDescription')}</p>
      </header>
      {students.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('noRisk')}</p>
      ) : (
        <ul className="space-y-2">
          {students.map((student) => (
            <li key={student.studentId} className="flex flex-wrap items-center gap-3 rounded-2xl p-2 hover:bg-surface-hover">
              <span
                aria-hidden="true"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-container text-xs font-semibold text-on-primary-container"
              >
                {initials(student.studentName)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{student.studentName}</span>
                <span className="block text-xs text-muted-foreground">
                  {[
                    student.overallMastery != null &&
                      t('overall', { value: format.percent(student.overallMastery) }),
                    t('weakConcepts', { count: student.weakConceptCount }),
                    student.forgettingCount ? t('forgettingCount', { count: student.forgettingCount }) : false,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <button
                type="button"
                className={SECONDARY_ACTION_CLASS}
                aria-label={t('viewStudentLabel', { name: student.studentName })}
                onClick={() => onSelect(student)}
              >
                {t('viewStudent')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
