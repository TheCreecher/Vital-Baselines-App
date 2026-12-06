import type { DailySeries } from '@/features/dashboard/types/dashboard';
import type { MetricDef } from '@/features/trends/types/trends';
import type { OuraDay } from '@/features/wearables/types/wearables';

const PICK: Record<string, { unit: string; digits: number; pick: (d: OuraDay) => number | undefined }> = {
  oura_sleep: { unit: 'h', digits: 1, pick: (d) => d.sleepHours },
  oura_hrv: { unit: 'ms', digits: 0, pick: (d) => d.hrv },
  oura_readiness: { unit: 'score', digits: 0, pick: (d) => d.readiness },
  oura_steps: { unit: 'steps', digits: 0, pick: (d) => d.steps },
};

/** Imported Oura days, one value per day as Oura assigns it. */
export function ouraDaily(metric: MetricDef, ouraDays: OuraDay[], profileID: string): DailySeries | null {
  const def = PICK[metric.id];
  if (!def) return null;
  const days: Record<string, number> = {};
  for (const d of ouraDays) {
    const v = d.profileID === profileID ? def.pick(d) : undefined;
    if (typeof v === 'number') days[d.date] = v;
  }
  return { id: metric.id, label: metric.label, icon: metric.icon, group: metric.group, unit: def.unit, digits: def.digits, mode: 'value', days };
}
