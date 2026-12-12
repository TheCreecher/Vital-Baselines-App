import type { Nutrients } from '@/features/nutrition/types/nutrition';

/** A saved meal's nutrients times a serving multiplier; micros scale the same way. */
export function scaleNutrients(n: Nutrients, by: number): Nutrients {
  const r = (v: number | undefined) => (v === undefined ? undefined : Math.round(v * by * 100) / 100);
  const micros: Record<string, number> = {};
  for (const [k, v] of Object.entries(n.micros ?? {})) micros[k] = Math.round(v * by * 1000) / 1000;
  return {
    calories: r(n.calories) ?? 0,
    protein: r(n.protein) ?? 0,
    carbs: r(n.carbs) ?? 0,
    fat: r(n.fat) ?? 0,
    fiberSoluble: r(n.fiberSoluble) ?? 0,
    fiberInsoluble: r(n.fiberInsoluble) ?? 0,
    fiberTotal: r(n.fiberTotal),
    micros,
  };
}
