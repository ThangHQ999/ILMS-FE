'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { Agenda } from '../../schemas/overview.schema';
import { activityHref, formatDateTime } from '../../utils/overview';
import { Block, LINK_CLASS, type BlockState } from './Block';

interface AgendaProps extends BlockState {
  agenda: Agenda | undefined;
}

export function TodoCard({ agenda, ...state }: AgendaProps) {
  const t = useTranslations('dashboard.overview');
  const locale = useLocale();
  const todos = agenda?.todos ?? [];

  return (
    <Block
      {...state}
      id="dashboard-todo"
      title={t('todoTitle')}
      action={
        <Link className={`${LINK_CLASS} text-sm`} href="/assignments">
          {t('seeDeadlines')}
        </Link>
      }
      emptyText={todos.length === 0 ? t('todoEmpty') : null}
    >
      <ul className="space-y-2">
        {todos.map((item) => (
          <li key={item.deliveryId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background p-4">
            <div className="min-w-0">
              <p className={`text-xs font-semibold ${item.status === 'OVERDUE' ? 'text-destructive' : 'text-muted-foreground'}`}>
                {t(`type${item.type}`)} · {t(`status${item.status}`)}
              </p>
              <p className="break-words font-medium">{item.title}</p>
              <p className="break-words text-xs text-muted-foreground">
                {item.className}
                {item.status === 'UPCOMING' && item.opensAt
                  ? ` · ${t('opensAt', { date: formatDateTime(item.opensAt, locale) })}`
                  : item.dueAt
                    ? ` · ${t('dueAt', { date: formatDateTime(item.dueAt, locale) })}`
                    : ''}
              </p>
            </div>
            {item.status !== 'UPCOMING' && (
              <Link className={`${LINK_CLASS} text-sm`} href={activityHref(item)}>
                {t('open')}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {agenda && agenda.totalTodos > todos.length && (
        <p className="text-xs text-muted-foreground">{t('moreTodos', { count: agenda.totalTodos - todos.length })}</p>
      )}
    </Block>
  );
}

export function GradesCard({ agenda, ...state }: AgendaProps) {
  const t = useTranslations('dashboard.overview');
  const grades = agenda?.recentGrades ?? [];

  return (
    <Block {...state} id="dashboard-grades" title={t('gradesTitle')} emptyText={grades.length === 0 ? t('gradesEmpty') : null}>
      <ul className="space-y-2">
        {grades.map((item) => (
          <li key={item.deliveryId} className="rounded-2xl bg-background p-3 text-sm">
            <Link className="block break-words rounded font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href={activityHref(item)}>
              {item.title}
            </Link>
            <p className="text-xs text-muted-foreground">
              {item.scoreMax ? `${item.score}/${item.scoreMax}` : item.score} · {item.className}
            </p>
          </li>
        ))}
      </ul>
    </Block>
  );
}
