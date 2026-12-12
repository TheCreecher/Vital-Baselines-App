import type { DailySeries } from '@/features/dashboard/types/dashboard';
import { netCarbs } from '@/features/nutrition/store/nutrition-store';
import type { Meal } from '@/features/nutrition/types/nutrition';
import { fiberOf } from '@/features/nutrition/utils/net-carbs';
import type { MetricDef } from '@/features/trends/types/trends';
import { dayKey } from '@/lib/dates';

const PICK: Record<string, { unit: string; pick: (m: Meal) => number }> = {
  n_calories: { unit: 'cal', pick: (m) => m.calories },
  n_protein: { unit: 'g', pick: (m) => m.protein },
  n_net: { unit: 'g', pick: (m) => netCarbs(m) },
  n_fat: { unit: 'g', pick: (m) => m.fat },
  n_fiber: { unit: 'g', pick: (m) => fiberOf(m) },
};

/** Logged meals summed per day. Unlike Charts, today counts too, as a running total. */
export function nutritionDaily(metric: MetricDef, meals: Meal[], profileID: string): DailySeries | null {
  const def = PICK[metric.id];
  if (!def) return null;
  const days: Record<string, number> = {};
  for (const m of meals) {
    if (m.profileID !== profileID) continue;
    const k = dayKey(m.eatenAt);
    days[k] = (days[k] ?? 0) + def.pick(m);
  }
  return { id: metric.id, label: metric.label, icon: metric.icon, group: metric.group, unit: def.unit, digits: 0, mode: 'total', days };
}
