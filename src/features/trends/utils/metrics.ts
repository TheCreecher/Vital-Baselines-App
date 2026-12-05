import type { LabResult } from '@/features/labs/types/labs';
import { MARKERS } from '@/features/labs/utils/lab-catalog';
import type { LogEntry } from '@/features/log/types/log';
import { fieldByKey } from '@/features/log/utils/catalog';
import { netCarbs } from '@/features/nutrition/store/nutrition-store';
import type { Meal } from '@/features/nutrition/types/nutrition';
import type { Units } from '@/features/profile/types/profile';
import type { OuraDay } from '@/features/wearables/types/wearables';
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
  { id: 'w_sleep_score', label: 'Sleep score', group: 'Wearable', icon: 'sleep' },
  { id: 'w_readiness', label: 'Readiness', group: 'Wearable', icon: 'battery-charging-medium' },
  { id: 'w_total_sleep', label: 'Total sleep', group: 'Wearable', icon: 'clock-outline' },
  { id: 'w_hrv', label: 'Overnight HRV', group: 'Wearable', icon: 'pulse' },
  { id: 'w_hr', label: 'Overnight HR', group: 'Wearable', icon: 'heart' },
  { id: 'oura_sleep', label: 'Oura sleep', group: 'Wearable', icon: 'ring' },
  { id: 'oura_hrv', label: 'Oura HRV', group: 'Wearable', icon: 'heart-flash' },
  { id: 'oura_readiness', label: 'Oura readiness', group: 'Wearable', icon: 'gauge' },
  { id: 'oura_steps', label: 'Oura steps', group: 'Wearable', icon: 'walk' },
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
  { id: 'eye_strain', label: 'Eye strain', group: 'Vision', icon: 'eye' },
  { id: 'eye_dryness', label: 'Eye dryness', group: 'Vision', icon: 'eye-outline' },
  { id: 'eye_clarity', label: 'Vision clarity', group: 'Vision', icon: 'eye-check-outline' },
  { id: 'lab_ldl', label: 'LDL-C', group: 'Labs', icon: 'flask-outline' },
  { id: 'lab_hdl', label: 'HDL-C', group: 'Labs', icon: 'flask-outline' },
  { id: 'lab_trig', label: 'Triglycerides', group: 'Labs', icon: 'flask-outline' },
  { id: 'lab_total_chol', label: 'Total cholesterol', group: 'Labs', icon: 'flask-outline' },
  { id: 'lab_a1c', label: 'HbA1c', group: 'Labs', icon: 'water-percent' },
  { id: 'lab_glucose', label: 'Fasting glucose', group: 'Labs', icon: 'water-percent' },
  { id: 'lab_alt', label: 'ALT', group: 'Labs', icon: 'flask-outline' },
  { id: 'lab_vitd', label: 'Vitamin D', group: 'Labs', icon: 'white-balance-sunny' },
  { id: 'lab_tsh', label: 'TSH', group: 'Labs', icon: 'flask-outline' },
  { id: 'lab_hscrp', label: 'hs-CRP', group: 'Labs', icon: 'flask-outline' },
  { id: 'lab_total_t', label: 'Testosterone', group: 'Labs', icon: 'flask-outline' },
];

/** Selection key that gates a Trends metric; null means always available. */
export function metricKey(id: string): string | null {
  if (id.startsWith('oura_')) return null;
  if (id.startsWith('n_')) return `macro:${{ n_calories: 'calories', n_protein: 'protein', n_net: 'netCarbs', n_fat: 'fat', n_fiber: 'fiber' }[id] ?? 'calories'}`;
  if (id === 'sleep') return 'session:sleep';
  if (id === 'fasting') return 'session:fasting';
  if (id.startsWith('lab_')) {
    const marker = MARKERS.find((m) => m.key === id.slice(4));
    return marker ? `panel:${marker.panelID}` : 'lab:quick';
  }
  return id;
}

export const metricByID = (id: string) => METRICS.find((m) => m.id === id) ?? METRICS[0];

const NUTRITION: Record<string, { unit: string; pick: (m: Meal) => number }> = {
  n_calories: { unit: 'cal', pick: (m) => m.calories },
  n_protein: { unit: 'g', pick: (m) => m.protein },
  n_net: { unit: 'g', pick: (m) => netCarbs(m) },
  n_fat: { unit: 'g', pick: (m) => m.fat },
  n_fiber: { unit: 'g', pick: (m) => m.fiberSoluble + m.fiberInsoluble },
};

const OURA: Record<string, { unit: string; digits: number; pick: (d: OuraDay) => number | undefined }> = {
  oura_sleep: { unit: 'h', digits: 1, pick: (d) => d.sleepHours },
  oura_hrv: { unit: 'ms', digits: 0, pick: (d) => d.hrv },
  oura_readiness: { unit: 'score', digits: 0, pick: (d) => d.readiness },
  oura_steps: { unit: 'steps', digits: 0, pick: (d) => d.steps },
};

export interface SeriesContext {
  labs?: LabResult[];
  oura?: OuraDay[];
}

export function buildSeries(id: string, entries: LogEntry[], meals: Meal[], profileID: string, units: Units, ctx: SeriesContext = {}): Series {
  const metric = metricByID(id);
  if (id.startsWith('lab_')) {
    const key = id.slice(4);
    const marker = MARKERS.find((m) => m.key === key);
    const spec = unitSpec(marker?.unitKind, marker?.unit, units, marker?.digits ?? 1);
    const points = (ctx.labs ?? [])
      .filter((r) => r.profileID === profileID && typeof r.values[key] === 'number')
      .map((r) => ({ t: new Date(r.date).getTime(), v: spec.toDisplay(r.values[key]) }))
      .sort((a, b) => a.t - b.t);
    return { metric, unit: spec.label, digits: spec.digits, points };
  }
  const oura = OURA[id];
  if (oura) {
    const points: Point[] = [];
    for (const d of ctx.oura ?? []) {
      const v = d.profileID === profileID ? oura.pick(d) : undefined;
      if (typeof v === 'number') points.push({ t: startOfDay(d.date).getTime() + 8 * MS.hour, v });
    }
    return { metric, unit: oura.unit, digits: oura.digits, points: points.sort((a, b) => a.t - b.t) };
  }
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
  return Number.isFinite(days) ? startOfDay(now - days * MS.day).getTime() : -Infinity;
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
