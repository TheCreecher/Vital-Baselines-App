import type { NetCarbRule, Nutrients } from '@/features/nutrition/types/nutrition';
import { POLYOL_KEYS } from '@/features/nutrition/utils/metric-catalog';

export const DEFAULT_NET_CARB_RULE: NetCarbRule = {
  subtractFiber: true,
  sugarAlcohols: 'byType',
  rates: { erythritol: 1, allulose: 1, other: 0.5 },
};

/** Total fiber: the label's total when entered, otherwise soluble + insoluble. */
export function fiberOf(n: Pick<Nutrients, 'fiberTotal' | 'fiberSoluble' | 'fiberInsoluble'>): number {
  if (n.fiberTotal !== undefined && n.fiberTotal !== null) return n.fiberTotal;
  return (n.fiberSoluble ?? 0) + (n.fiberInsoluble ?? 0);
}

/** Sugar alcohols total: the entered total, raised to the sum of entered subtypes if those add up to more. */
export function sugarAlcoholTotal(micros: Record<string, number>): number {
  const typed = POLYOL_KEYS.reduce((a, k) => a + (micros[k] ?? 0), 0);
  return Math.max(micros.sugar_alcohol ?? 0, typed);
}

function sugarAlcoholSubtracted(micros: Record<string, number>, rule: NetCarbRule): number {
  const total = sugarAlcoholTotal(micros);
  if (rule.sugarAlcohols === 'none') return 0;
  if (rule.sugarAlcohols === 'all') return total;
  const ery = micros.polyol_erythritol ?? 0;
  const allu = micros.polyol_allulose ?? 0;
  const rest = Math.max(0, total - ery - allu);
  return ery * rule.rates.erythritol + allu * rule.rates.allulose + rest * rule.rates.other;
}

/** Net carbs under a rule: total carbs, minus fiber when on, minus sugar alcohols as the rule says. */
export function computeNetCarbs(n: Nutrients, rule: NetCarbRule): number {
  const fiber = rule.subtractFiber ? fiberOf(n) : 0;
  return Math.max(0, n.carbs - fiber - sugarAlcoholSubtracted(n.micros ?? {}, rule));
}

/** One line describing the rule, for cards and reports. */
export function describeRule(rule: NetCarbRule): string {
  const parts = ['Total carbs'];
  if (rule.subtractFiber) parts.push('fiber');
  if (rule.sugarAlcohols === 'all') parts.push('all sugar alcohols');
  if (rule.sugarAlcohols === 'byType') {
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    parts.push(`sugar alcohols by type (erythritol ${pct(rule.rates.erythritol)}, allulose ${pct(rule.rates.allulose)}, others ${pct(rule.rates.other)})`);
  }
  return parts.join(' − ');
}
