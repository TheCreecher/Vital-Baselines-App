import type { Point } from '@/features/trends/types/trends';

export interface Scale {
  min: number;
  max: number;
  ticks: number[];
}

function niceStep(span: number, count: number): number {
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * mag;
}

export function scaleFor(points: Point[], count = 3): Scale {
  if (points.length === 0) return { min: 0, max: 1, ticks: [0, 1] };
  let lo = Math.min(...points.map((p) => p.v));
  let hi = Math.max(...points.map((p) => p.v));
  if (hi - lo < 1e-9) {
    lo -= Math.max(1, Math.abs(lo) * 0.05);
    hi += Math.max(1, Math.abs(hi) * 0.05);
  }
  const step = niceStep(hi - lo, count);
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(Number(v.toFixed(6)));
  return { min, max, ticks };
}

export function fmtTick(v: number): string {
  const a = Math.abs(v);
  if (a >= 10000) return `${Math.round(v / 1000)}k`;
  if (a >= 100) return String(Math.round(v));
  if (a >= 10) return String(Math.round(v * 10) / 10);
  return String(Math.round(v * 100) / 100);
}

export interface DateTick {
  t: number;
  label: string;
}

const DAY_STEPS = [2, 3, 5, 7, 14, 15, 30];
const LABEL_PX = 44;

/**
 * Date labels on local midnights. Every day for spans of 8 days or less, otherwise the smallest
 * step that leaves about 44 px per label. Labels read "Dec 1", "2", "3"; the month repeats only
 * when it changes.
 */
export function dateTicks(t0: number, t1: number, plotW: number): DateTick[] {
  if (!(t1 > t0)) return [];
  const first = new Date(t0);
  first.setHours(0, 0, 0, 0);
  if (first.getTime() < t0) first.setDate(first.getDate() + 1);
  const days: Date[] = [];
  for (const d = new Date(first); d.getTime() <= t1; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  if (days.length === 0) return [];
  const fit = Math.max(1, Math.floor(plotW / LABEL_PX));
  const step = days.length <= 8 ? 1 : (DAY_STEPS.find((s) => Math.ceil(days.length / s) <= fit) ?? Math.ceil(days.length / fit));
  const picked = days.filter((_, i) => i % step === 0);
  let lastMonth = -1;
  return picked.map((d) => {
    const month = d.getMonth() + d.getFullYear() * 12;
    const label = month === lastMonth ? String(d.getDate()) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    lastMonth = month;
    return { t: d.getTime(), label };
  });
}
