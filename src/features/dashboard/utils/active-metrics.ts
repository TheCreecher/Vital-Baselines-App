import type { DailySeries } from '@/features/dashboard/types/dashboard';
import { addDays, dayKey, localTime } from '@/lib/dates';

/** A metric counts as active when it has a value on any of the last 7 calendar days, today included. */
export function isActive(s: DailySeries, today: string): boolean {
  const from = dayKey(addDays(new Date(localTime(today)), -6));
  return Object.keys(s.days).some((day) => day >= from && day <= today);
}

/** Active metrics, or every tracked metric while "Show all" is on for this session. */
export function activeMetrics(series: DailySeries[], today: string, showAll: boolean): { shown: DailySeries[]; hidden: number } {
  if (showAll) return { shown: series, hidden: 0 };
  const shown = series.filter((s) => isActive(s, today));
  return { shown, hidden: series.length - shown.length };
}
