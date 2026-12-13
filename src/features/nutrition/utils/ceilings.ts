import type { Targets } from '@/features/nutrition/types/nutrition';
import { LIMIT_KEYS } from '@/features/nutrition/utils/metric-catalog';
import { trimNumber } from '@/lib/units';

export interface Goal {
  /** The number the bar fills toward. */
  target: number;
  /** A ceiling the person set (or a limit-type target). Over it the bar turns rose. */
  ceiling?: number;
}

/** Target and ceiling for a metric. kind macro uses the Targets fields, micro the micros map. */
export function goalOf(targets: Targets, kind: 'macro' | 'micro', key: string): Goal {
  const up = targets.upper?.[key];
  if (kind === 'micro') {
    const t = targets.micros[key] ?? 0;
    const ceiling = up ?? (LIMIT_KEYS.has(key) && t > 0 ? t : undefined);
    return { target: t || ceiling || 0, ceiling };
  }
  const macroTargets: Record<string, number | undefined> = {
    calories: targets.calories,
    protein: targets.protein,
    netCarbs: targets.netCarbs,
    carbs: targets.carbs,
    fat: targets.fat,
    fiber: targets.fiber,
  };
  const t = macroTargets[key] ?? 0;
  return { target: t || up || 0, ceiling: up };
}

/** The line under a bar: what is left, or how far over the ceiling the day is. */
export function goalLine(value: number, goal: Goal, unit: string): { text: string; over: boolean } {
  const fmt = (n: number) => `${trimNumber(n, n < 10 ? 1 : 0)} ${unit}`;
  if (goal.ceiling !== undefined && value > goal.ceiling) return { text: `Over the ceiling you set by ${fmt(value - goal.ceiling)}`, over: true };
  if (goal.ceiling !== undefined) return { text: `${fmt(goal.ceiling - value)} under ceiling`, over: false };
  if (goal.target > 0 && value < goal.target) return { text: `${fmt(goal.target - value)} remaining`, over: false };
  if (goal.target > 0) return { text: 'Target reached', over: false };
  return { text: 'No target set', over: false };
}
