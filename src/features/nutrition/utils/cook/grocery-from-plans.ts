import type { GroceryInput } from '@/features/nutrition/types/cookbook';
import type { PlannedMeal, Recipe } from '@/features/nutrition/types/nutrition';
import { aisleOf, consolidate, groceryFromIngredients } from '@/features/nutrition/utils/cook/grocery';

/**
 * Planned meals from one day key to another (inclusive) → grocery lines. A recipe plan brings its
 * ingredients scaled by planned servings over the recipe's base servings; anything else brings its name.
 */
export function groceryFromPlans(plans: PlannedMeal[], recipes: Recipe[], profileID: string, from: string, to: string): { items: GroceryInput[]; planCount: number } {
  const [lo, hi] = from <= to ? [from, to] : [to, from];
  const inRange = plans.filter((p) => p.profileID === profileID && p.date >= lo && p.date <= hi && p.status !== 'skipped');
  const lines: GroceryInput[] = [];
  for (const p of inRange) {
    const recipe = p.recipeID ? recipes.find((r) => r.id === p.recipeID) : undefined;
    if (recipe && recipe.ingredients.length > 0) {
      lines.push(...groceryFromIngredients(recipe.ingredients, p.servings / Math.max(recipe.servings, 0.01), `${recipe.name} · plan`));
      continue;
    }
    lines.push({ name: p.name, quantity: p.servings, unit: p.servings === 1 ? 'serving' : 'servings', aisle: aisleOf(p.name), sourceLabel: 'Plan' });
  }
  return { items: consolidate(lines), planCount: inRange.length };
}
