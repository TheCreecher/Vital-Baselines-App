import type { CustomRange, RangeID, ResolvedRange } from '@/features/dashboard/types/range';
import { addDays, dayKey, daysBetween, endOfDay, fmtShort, localTime, startOfDay } from '@/lib/dates';

export const RANGE_IDS: RangeID[] = ['Today', '7D', '30D', '90D', '6M', '1Y', 'All', 'Custom'];

const FIXED_DAYS: Record<Exclude<RangeID, 'All' | 'Custom'>, number> = { Today: 1, '7D': 7, '30D': 30, '90D': 90, '6M': 182, '1Y': 365 };

const RANGE_LABEL: Record<RangeID, string> = {
  Today: 'Today',
  '7D': 'Last 7 days',
  '30D': 'Last 30 days',
  '90D': 'Last 90 days',
  '6M': 'Last 6 months',
  '1Y': 'Last 12 months',
  All: 'All time',
  Custom: 'Custom',
};

export function defaultCustom(now: number): CustomRange {
  return { from: dayKey(addDays(new Date(now), -6)), to: dayKey(now) };
}

/** N whole calendar days ending on `lastDay`, plus the N days before them. */
function window(id: RangeID, firstDay: Date, lastDay: Date, label: string): ResolvedRange {
  const days = daysBetween(firstDay, lastDay) + 1;
  const start = startOfDay(firstDay).getTime();
  const end = endOfDay(lastDay).getTime();
  const priorEnd = endOfDay(addDays(firstDay, -1)).getTime();
  const priorStart = startOfDay(addDays(firstDay, -days)).getTime();
  return { id, start, end, days, prior: { start: priorStart, end: priorEnd }, label };
}

/**
 * Turns a range choice into inclusive calendar-day bounds. Today is the current calendar day only
 * (its prior period is yesterday). Fixed ranges count today as their last day. Custom swaps its
 * dates when they are entered backwards.
 */
export function resolveRange(id: RangeID, now: number, custom?: CustomRange): ResolvedRange {
  const today = startOfDay(now);
  if (id === 'All') return { id, start: -Infinity, end: endOfDay(now).getTime(), days: Infinity, prior: null, label: RANGE_LABEL.All };
  if (id === 'Custom') {
    const c = custom ?? defaultCustom(now);
    const a = startOfDay(localTime(c.from));
    const b = startOfDay(localTime(c.to));
    const [first, last] = a.getTime() <= b.getTime() ? [a, b] : [b, a];
    const label = dayKey(first) === dayKey(last) ? fmtShort(first) : `${fmtShort(first)} – ${fmtShort(last)}`;
    return window(id, first, last, label);
  }
  const n = FIXED_DAYS[id];
  return window(id, addDays(today, -(n - 1)), today, RANGE_LABEL[id]);
}

export const withinRange = (t: number, r: { start: number; end: number }) => t >= r.start && t <= r.end;

/** Words for "compared with the prior period", e.g. "vs previous 7 days". */
export function priorLabel(r: ResolvedRange): string {
  if (!r.prior) return '';
  if (r.id === 'Today') return 'vs yesterday';
  return `vs previous ${r.days} ${r.days === 1 ? 'day' : 'days'}`;
}
