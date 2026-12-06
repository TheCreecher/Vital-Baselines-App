import type { DailySeries, MetricSummary } from '@/features/dashboard/types/dashboard';
import type { ResolvedRange } from '@/features/dashboard/types/range';
import { deltaText } from '@/features/dashboard/utils/delta';
import { withinRange } from '@/features/dashboard/utils/range';
import type { LogEntry } from '@/features/log/types/log';
import { fieldByKey } from '@/features/log/utils/catalog';
import { dayTotals } from '@/features/log/utils/day-totals';
import type { Units } from '@/features/profile/types/profile';
import type { MetricDef } from '@/features/trends/types/trends';
import { dayKey, localTime } from '@/lib/dates';
import { unitSpec } from '@/lib/units';

/** A Log metric per day, combined the way Log's day totals combine it (sum, latest or average); saved entries only. */
export function logDaily(metric: MetricDef, entries: LogEntry[], profileID: string, units: Units): DailySeries | null {
  const own = entries.filter((e) => e.profileID === profileID);
  if (metric.id === 'sleep' || metric.id === 'fasting') {
    const days: Record<string, number> = {};
    const sorted = [...own].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
    for (const e of sorted) {
      const v = metric.id === 'sleep' ? e.sleepHours : e.fastingHours;
      if (typeof v === 'number') days[dayKey(e.measuredAt)] = v;
    }
    return { id: metric.id, label: metric.label, icon: metric.icon, group: metric.group, unit: 'h', digits: 1, mode: 'value', days };
  }
  const field = fieldByKey(metric.id);
  if (!field) return null;
  const spec = unitSpec(field.unitKind, field.unit, units, field.digits ?? 1);
  const loggedDays = new Set(own.filter((e) => typeof e.values[field.key] === 'number').map((e) => dayKey(e.measuredAt)));
  const days: Record<string, number> = {};
  for (const day of loggedDays) {
    const v = dayTotals(own, {}, profileID, [field], day).combined[field.key];
    if (typeof v === 'number') days[day] = spec.toDisplay(v);
  }
  return { id: metric.id, label: metric.label, icon: metric.icon, group: metric.group, unit: spec.label, digits: spec.digits, mode: field.combine === 'sum' ? 'total' : 'value', days };
}

const valuesIn = (s: DailySeries, r: { start: number; end: number }) =>
  Object.entries(s.days)
    .filter(([day]) => withinRange(localTime(day), r))
    .map(([, v]) => v);

const mean = (vs: number[]) => (vs.length === 0 ? undefined : vs.reduce((a, b) => a + b, 0) / vs.length);

/** Today: that day's value. Longer ranges: the average over days that have an entry, with the count. */
export function summarize(s: DailySeries, r: ResolvedRange): MetricSummary {
  const now = valuesIn(s, r);
  const before = r.prior ? valuesIn(s, r.prior) : [];
  const value = mean(now);
  const prior = mean(before);
  const base = { id: s.id, label: s.label, icon: s.icon, group: s.group, unit: s.unit, digits: s.digits, value, daysLogged: now.length };
  if (r.id === 'Today') {
    const caption = value === undefined ? 'Nothing logged today' : s.mode === 'total' ? "Today's total" : 'Today';
    return { ...base, caption, delta: deltaText(value, prior, s.unit, s.digits, r) };
  }
  const caption =
    value === undefined ? 'Nothing logged in this range' : `${s.mode === 'total' ? 'Daily total, averaged' : 'Average'} · ${now.length} ${now.length === 1 ? 'day' : 'days'} logged`;
  return { ...base, caption, delta: deltaText(value, prior, s.unit, s.digits, r) };
}
