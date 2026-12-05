import type { LogEntry } from '@/features/log/types/log';

export function latestRxEntry(entries: LogEntry[], prefix: 'gl' | 'cl'): LogEntry | undefined {
  return entries
    .filter((e) => Object.keys(e.values).some((k) => k.startsWith(`${prefix}_`)))
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt))[0];
}

export const examDateOf = (e: LogEntry) => (typeof e.values.exam_date === 'string' ? e.values.exam_date : e.measuredAt);
