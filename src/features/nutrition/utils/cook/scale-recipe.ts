import type { Recipe, RecipeIngredient } from '@/features/nutrition/types/nutrition';
import { kitchenNumber, round2, unitFor } from '@/features/nutrition/utils/cook/units';

/** The serving multiplier for a chosen serving count against the recipe's base servings. */
export function servingFactor(baseServings: number, wanted: number): number {
  if (!(baseServings > 0) || !(wanted > 0)) return 1;
  return wanted / baseServings;
}

export function scaleAmount(amount: number | undefined, factor: number): number | undefined {
  return amount === undefined ? undefined : round2(amount * factor);
}

/** "1 1/2 cups rolled oats", "1 can beans" at the chosen scale; no amount reads as just the name. */
export function ingredientText(i: Pick<RecipeIngredient, 'amount' | 'unit' | 'name'>, factor = 1): string {
  const a = scaleAmount(i.amount, factor);
  if (a === undefined) return i.name;
  const unit = unitFor(i.unit, a);
  return [kitchenNumber(a), unit, i.name].filter((x) => x !== undefined && x !== '').join(' ');
}

/** "Prep 15 min · Cook 30 min"; empty when neither is set. */
export const recipeTimes = (r: Pick<Recipe, 'prepMinutes' | 'cookMinutes'>): string =>
  [r.prepMinutes ? `Prep ${r.prepMinutes} min` : null, r.cookMinutes ? `Cook ${r.cookMinutes} min` : null].filter((x) => x !== null).join(' · ');
