'use client';

import { useFormatter } from 'next-intl';

/** Locale-aware display of the 0-100 values and timestamps the mastery APIs return. */
export function useMasteryFormat() {
  const format = useFormatter();
  return {
    percent: (value: number) =>
      format.number(value / 100, { style: 'percent', maximumFractionDigits: 1 }),
    dateTime: (value: string) => {
      const date = new Date(value);
      return Number.isNaN(date.getTime())
        ? value
        : format.dateTime(date, { dateStyle: 'medium', timeStyle: 'short' });
    },
    day: (date: Date) => format.dateTime(date, { month: 'short', day: 'numeric' }),
  };
}
