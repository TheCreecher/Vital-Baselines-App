import type { MetricDef, NetCarbRule, Nutrients } from '@/features/nutrition/types/nutrition';
import { computeNetCarbs, fiberOf } from '@/features/nutrition/utils/net-carbs';

/** A day's (or meal's) value for one catalog metric. Micros are expected already through effectiveMicros. */
export function metricValue(total: Nutrients, def: Pick<MetricDef, 'kind' | 'key'>, rule: NetCarbRule): number {
  if (def.kind === 'micro') return total.micros[def.key] ?? 0;
  const macros: Record<string, number> = {
    calories: total.calories,
    protein: total.protein,
    fat: total.fat,
    carbs: total.carbs,
    netCarbs: computeNetCarbs(total, rule),
    fiber: fiberOf(total),
  };
  return macros[def.key] ?? 0;
}
