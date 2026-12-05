import type { LogEntry } from '@/features/log/types/log';
import { fieldByKey } from '@/features/log/utils/catalog';
import { netCarbs } from '@/features/nutrition/store/nutrition-store';
import type { Meal } from '@/features/nutrition/types/nutrition';
import type { Units } from '@/features/profile/types/profile';
import type { MetricDef, Point, RangeID, Series } from '@/features/trends/types/trends';
import { MS, dayKey, startOfDay } from '@/lib/dates';
import { unitSpec } from '@/lib/units';

export const RANGES: RangeID[] = ['7D', '30D', '90D', '6M', '1Y', 'All'];
const RANGE_DAYS: Record<RangeID, number> = { '7D': 7, '30D': 30, '90D': 90, '6M': 182, '1Y': 365, All: Infinity };

export const METRICS: MetricDef[] = [
  { id: 'weight', label: 'Weight', group: 'Body', icon: 'scale-bathroom' },
  { id: 'body_fat', label: 'Body fat', group: 'Body', icon: 'percent-outline' },
  { id: 'skeletal_muscle', label: 'Skeletal muscle', group: 'Body', icon: 'arm-flex' },
  { id: 'natural_waist', label: 'Natural waist', group: 'Body', icon: 'tape-measure' },
  { id: 'rhr', label: 'Resting HR', group: 'Vitals', icon: 'heart' },
  { id: 'bp_sys', label: 'Systolic BP', group: 'Vitals', icon: 'heart-pulse' },
  { id: 'bp_dia', label: 'Diastolic BP', group: 'Vitals', icon: 'heart-pulse' },
  { id: 'sleep', label: 'Sleep', group: 'Sleep & PAP', icon: 'weather-night' },
  { id: 'ahi', label: 'AHI', group: 'Sleep & PAP', icon: 'weather-windy' },
  { id: 'pap_usage', label: 'PAP usage', group: 'Sleep & PAP', icon: 'clock-outline' },
  { id: 'spo2_min', label: 'SpO₂ minimum', group: 'Sleep & PAP', icon: 'water-percent' },
  { id: 'fasting', label: 'Fasting window', group: 'Nutrition', icon: 'timer-sand' },
  { id: 'n_calories', label: 'Calories', group: 'Nutrition', icon: 'fire' },
  { id: 'n_protein', label: 'Protein', group: 'Nutrition', icon: 'dumbbell' },
  { id: 'n_net', label: 'Net carbs', group: 'Nutrition', icon: 'silverware-fork-knife' },
  { id: 'n_fat', label: 'Fat', group: 'Nutrition', icon: 'water-outline' },
  { id: 'n_fiber', label: 'Fiber', group: 'Nutrition', icon: 'barley' },
  { id: 'sodium', label: 'Sodium', group: 'Hydration', icon: 'shaker-outline' },
  { id: 'potassium', label: 'Potassium', group: 'Hydration', icon: 'leaf' },
  { id: 'fluid_water', label: 'Water', group: 'Hydration', icon: 'cup-water' },
  { id: 'energy', label: 'Energy', group: 'Energy', icon: 'battery-medium' },
  { id: 'mood', label: 'Mood', group: 'Energy', icon: 'emoticon-outline' },
  { id: 'stress', label: 'Stress', group: 'Energy', icon: 'head-flash-outline' },
  { id: 'steps', label: 'Steps', group: 'Training', icon: 'walk' },
  { id: 'train_minutes', label: 'Training minutes', group: 'Training', icon: 'run' },
];

export const metricByID = (id: string) => METRICS.find((m) => m.id === id) ?? METRICS[0];

const NUTRITION: Record<string, { unit: string; pick: (m: Meal) => number }> = {
  n_calories: { unit: 'cal', pick: (m) => m.calories },
  n_protein: { unit: 'g', pick: (m) => m.protein },
  n_net: { unit: 'g', pick: (m) => netCarbs(m) },
  n_fat: { unit: 'g', pick: (m) => m.fat },
  n_fiber: { unit: 'g', pick: (m) => m.fiberSoluble + m.fiberInsoluble },
};

export function buildSeries(id: string, entries: LogEntry[], meals: Meal[], profileID: string, units: Units): Series {
  const metric = metricByID(id);
  const nut = NUTRITION[id];
  if (nut) {
    const byDay = new Map<string, number>();
    const today = dayKey(new Date());
    for (const m of meals) {
      if (m.profileID !== profileID) continue;
      const k = dayKey(m.eatenAt);
      if (k === today) continue;
      byDay.set(k, (byDay.get(k) ?? 0) + nut.pick(m));
    }
    const points = [...byDay.entries()].map(([k, v]) => ({ t: startOfDay(k).getTime() + 12 * MS.hour, v })).sort((a, b) => a.t - b.t);
    return { metric, unit: nut.unit, digits: 0, points };
  }
  if (id === 'sleep' || id === 'fasting') {
    const points: Point[] = [];
    for (const e of entries) {
      const v = id === 'sleep' ? e.sleepHours : e.fastingHours;
      if (typeof v === 'number') points.push({ t: new Date(e.measuredAt).getTime(), v });
    }
    return { metric, unit: 'h', digits: 1, points };
  }
  const field = fieldByKey(id);
  const spec = unitSpec(field?.unitKind, field?.unit, units, field?.digits ?? 1);
  const points: Point[] = [];
  for (const e of entries) {
    const raw = e.values[id];
    if (typeof raw === 'number') points.push({ t: new Date(e.measuredAt).getTime(), v: spec.toDisplay(raw) });
  }
  return { metric, unit: spec.label, digits: spec.digits, points };
}

export function rangeStart(range: RangeID, now: number): number {
  const days = RANGE_DAYS[range];
  return Number.isFinite(days) ? now - days * MS.day : -Infinity;
}

export function inRange(points: Point[], start: number): Point[] {
  return points.filter((p) => p.t >= start);
}

export interface Deltas {
  latest?: Point;
  vsPrevious?: number;
  vsBaseline?: number;
  baseline?: Point;
}

/** Previous = the entry before the latest; baseline = the first entry in the chosen range. */
export function deltas(all: Point[], visible: Point[]): Deltas {
  const latest = all[all.length - 1];
  if (!latest) return {};
  const prev = all[all.length - 2];
  const baseline = visible[0] ?? all[0];
  return {
    latest,
    baseline,
    vsPrevious: prev ? latest.v - prev.v : undefined,
    vsBaseline: baseline && baseline !== latest ? latest.v - baseline.v : undefined,
  };
}

export function perEntryChanges(points: Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 1; i < points.length; i += 1) out.push({ t: points[i].t, v: points[i].v - points[i - 1].v });
  return out;
}
