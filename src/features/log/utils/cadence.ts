import type { LogEntry, MeasureCadence } from '@/features/log/types/log';
import { BODY_KEYS } from '@/features/log/utils/catalog';
import { MS } from '@/lib/dates';

export const CADENCE_DAYS: Record<MeasureCadence, number> = { monthly: 30, biannual: 182 };

export interface MeasureDue {
  state: 'never' | 'ok' | 'soon' | 'overdue';
  label: string;
  last?: number;
  next?: number;
}

/** A "full set" is an entry with three or more tailor measurements. */
export function measureDue(entries: LogEntry[], cadence: MeasureCadence, now: number): MeasureDue {
  let last: number | undefined;
  for (const e of entries) {
    if (e.section === 'edema') continue;
    const n = Object.keys(e.values).filter((k) => BODY_KEYS.has(k) || k.startsWith('custom_')).length;
    if (n < 3) continue;
    const t = new Date(e.measuredAt).getTime();
    if (last === undefined || t > last) last = t;
  }
  if (last === undefined) return { state: 'never', label: 'Due now' };
  const next = last + CADENCE_DAYS[cadence] * MS.day;
  const days = Math.round((next - now) / MS.day);
  if (days < 0) return { state: 'overdue', label: `Overdue ${-days} d`, last, next };
  if (days <= 7) return { state: 'soon', label: days === 0 ? 'Due today' : `Due in ${days} d`, last, next };
  return { state: 'ok', label: `In ${days} d`, last, next };
}
