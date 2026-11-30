'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { DashboardClass } from '../../schemas/overview.schema';
import { classTitle } from '../../utils/overview';
import { Block, LINK_CLASS } from './Block';

const SHOWN = 6;

export function MyClassesCard({ classes, isTeaching }: { classes: DashboardClass[]; isTeaching: boolean }) {
  const t = useTranslations('dashboard.overview');

  return (
    <Block
      id="dashboard-classes"
      title={t(isTeaching ? 'classesTeaching' : 'classesLearning')}
      action={
        <Link className={`${LINK_CLASS} text-sm`} href="/classes">
          {t('allClasses', { count: classes.length })}
        </Link>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {classes.slice(0, SHOWN).map((item) => (
          <li key={item.id} className="min-w-0">
            <Link
              href={`/classes/${item.id}`}
              className="block h-full rounded-2xl bg-background p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="block break-words font-medium">{classTitle(item)}</span>
              <span className="block text-xs text-muted-foreground">
                {isTeaching
                  ? typeof item.enrolledCount === 'number' && t('students', { count: item.enrolledCount })
                  : item.instructor?.fullName}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Block>
  );
}
