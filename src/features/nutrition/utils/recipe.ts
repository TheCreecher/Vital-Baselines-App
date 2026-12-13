import { sumNutrients } from '@/features/nutrition/store/nutrition-store';
import type { Nutrients, PlannedMeal, Recipe, RecipeIngredient } from '@/features/nutrition/types/nutrition';
import { scaleNutrients } from '@/features/nutrition/utils/scale';

export const EMPTY_NUTRIENTS: Nutrients = { calories: 0, protein: 0, carbs: 0, fiberSoluble: 0, fiberInsoluble: 0, fat: 0, micros: {} };

/** The whole recipe: every ingredient added up, with calculated micros filled the same way a day is. */
export function recipeTotal(ingredients: RecipeIngredient[]): Nutrients {
  const asMeals = ingredients.map((i) => ({ ...nutrientsOf(i), id: i.id, name: i.name, profileID: '', slotID: '', eatenAt: '' }));
  return sumNutrients(asMeals);
}

/** One serving: the per-serving numbers the recipe was given, or the whole recipe divided by its yield. */
export function perServing(recipe: Pick<Recipe, 'ingredients' | 'servings'> & Partial<Pick<Recipe, 'perServingNutrition' | 'nutritionFrom'>>): Nutrients {
  if (recipe.nutritionFrom === 'entered' && recipe.perServingNutrition) return nutrientsOf(recipe.perServingNutrition);
  const yieldOf = recipe.servings > 0 ? recipe.servings : 1;
  return scaleNutrients(recipeTotal(recipe.ingredients), 1 / yieldOf);
}

/** What a plan item adds up to at its serving count. */
export function planTotal(plan: Pick<PlannedMeal, 'nutrients' | 'servings'>): Nutrients {
  return scaleNutrients(plan.nutrients, plan.servings);
}

/** Strips a preset or meal down to the nutrient fields. */
export function nutrientsOf(n: Nutrients): Nutrients {
  return {
    calories: n.calories,
    protein: n.protein,
    carbs: n.carbs,
    fat: n.fat,
    fiberSoluble: n.fiberSoluble,
    fiberInsoluble: n.fiberInsoluble,
    fiberTotal: n.fiberTotal,
    micros: { ...(n.micros ?? {}) },
  };
}
