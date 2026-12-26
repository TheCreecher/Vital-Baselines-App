import type { Nutrients } from '@/features/nutrition/types/nutrition';

/**
 * Builds one-serving nutrients for a static seed row. A missing fiber value stays absent
 * (`fiberTotal` undefined) rather than being coerced to 0, and missing micros are simply
 * omitted from the `micros` record.
 */
export const itemNutrients = (
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  fiber: number | undefined,
  micros: Record<string, number> = {},
): Nutrients => ({
  calories,
  protein,
  carbs,
  fat,
  fiberSoluble: 0,
  fiberInsoluble: 0,
  ...(fiber === undefined ? {} : { fiberTotal: fiber }),
  micros,
});
