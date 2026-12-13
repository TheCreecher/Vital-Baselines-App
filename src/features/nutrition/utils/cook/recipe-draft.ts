import type { RecipeDraft } from '@/features/nutrition/types/cookbook';
import type { RecipeInput } from '@/features/nutrition/types/nutrition';
import { EMPTY_NUTRIENTS } from '@/features/nutrition/utils/recipe';
import { uid } from '@/lib/uid';

/** A reviewed import draft → the recipe that is saved. Typed or imported per-serving numbers are kept as entered. */
export function draftToRecipe(d: RecipeDraft, profileID: string): RecipeInput {
  return {
    profileID,
    name: d.title,
    servings: d.servings > 0 ? d.servings : 1,
    category: d.category,
    tags: d.tags,
    prepMinutes: d.prepMinutes,
    cookMinutes: d.cookMinutes,
    steps: d.steps,
    notes: d.notes,
    ingredients: d.ingredients.map((i) => ({ ...EMPTY_NUTRIENTS, ...(i.nutrients ?? {}), micros: { ...(i.nutrients?.micros ?? {}) }, id: uid('ing'), name: i.name, amount: i.amount, unit: i.unit, source: 'paste' as const })),
    nutritionFrom: d.perServing ? 'entered' : 'ingredients',
    perServingNutrition: d.perServing,
  };
}
