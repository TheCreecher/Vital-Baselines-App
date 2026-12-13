import { useState } from 'react';

import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Nutrients, Recipe, RecipeIngredient } from '@/features/nutrition/types/nutrition';
import { splitSteps } from '@/features/nutrition/utils/cook/cook-steps';
import { EMPTY_NUTRIENTS, perServing } from '@/features/nutrition/utils/recipe';
import { parseNumber, trimNumber } from '@/lib/units';

export type NutritionMode = 'ingredients' | 'entered';

export interface EnteredFields {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
}

const fieldOf = (n: number | undefined) => (n === undefined || n === 0 ? '' : trimNumber(n, 1));
const minutesText = (n: number | undefined) => (n === undefined ? '' : String(n));
const minutesOf = (t: string) => {
  const n = parseNumber(t);
  return n !== undefined && n > 0 ? Math.round(n) : undefined;
};

/** The recipe being edited, kept as a draft until Save. */
export function useRecipeEditor(profileID: string, recipe?: Recipe, pending: RecipeIngredient[] = []) {
  const addRecipe = useNutritionStore((s) => s.addRecipe);
  const updateRecipe = useNutritionStore((s) => s.updateRecipe);
  const [name, setName] = useState(recipe?.name ?? '');
  const [servings, setServings] = useState(trimNumber(recipe?.servings ?? 1, 2));
  const [notes, setNotes] = useState(recipe?.notes ?? '');
  const [tags, setTags] = useState((recipe?.tags ?? []).join(', '));
  const [category, setCategory] = useState(recipe?.category ?? '');
  const [prep, setPrep] = useState(minutesText(recipe?.prepMinutes));
  const [cook, setCook] = useState(minutesText(recipe?.cookMinutes));
  const [steps, setSteps] = useState((recipe?.steps ?? []).join('\n'));
  const [mode, setMode] = useState<NutritionMode>(recipe?.nutritionFrom === 'entered' ? 'entered' : 'ingredients');
  const given = recipe?.perServingNutrition;
  const [entered, setEnteredState] = useState<EnteredFields>({
    calories: fieldOf(given?.calories),
    protein: fieldOf(given?.protein),
    carbs: fieldOf(given?.carbs),
    fat: fieldOf(given?.fat),
    fiber: fieldOf(given ? (given.fiberTotal ?? given.fiberSoluble + given.fiberInsoluble) : undefined),
  });
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(() => [...(recipe?.ingredients ?? []), ...pending]);

  const setEntered = (key: keyof EnteredFields, v: string) => setEnteredState((e) => ({ ...e, [key]: v }));

  const yieldOf = Math.max(0.25, parseNumber(servings) ?? 1);
  // Typed fields replace the five main numbers; micros the recipe already had (an import) are kept.
  const enteredNutrients: Nutrients = {
    ...(given ?? EMPTY_NUTRIENTS),
    micros: { ...(given?.micros ?? {}) },
    calories: parseNumber(entered.calories) ?? 0,
    protein: parseNumber(entered.protein) ?? 0,
    carbs: parseNumber(entered.carbs) ?? 0,
    fat: parseNumber(entered.fat) ?? 0,
    fiberTotal: parseNumber(entered.fiber) ?? 0,
    fiberSoluble: 0,
    fiberInsoluble: 0,
  };
  const serving = perServing({ ingredients, servings: yieldOf, nutritionFrom: mode, perServingNutrition: enteredNutrients });

  const upsert = (ing: RecipeIngredient) =>
    setIngredients((list) => (list.some((i) => i.id === ing.id) ? list.map((i) => (i.id === ing.id ? ing : i)) : [...list, ing]));
  const remove = (id: string) => setIngredients((list) => list.filter((i) => i.id !== id));

  const save = (): string => {
    const input = {
      profileID,
      name: name.trim() || 'Untitled recipe',
      servings: yieldOf,
      ingredients,
      notes: notes.trim() || undefined,
      tags: [...new Set(tags.split(',').map((t) => t.trim()).filter((t) => t.length > 0))],
      category: category.trim() || undefined,
      prepMinutes: minutesOf(prep),
      cookMinutes: minutesOf(cook),
      steps: splitSteps(steps),
      nutritionFrom: mode,
      perServingNutrition: serving,
    };
    if (recipe) {
      updateRecipe(recipe.id, input);
      return recipe.id;
    }
    return addRecipe(input);
  };

  return {
    name, setName, servings, setServings, notes, setNotes, tags, setTags, category, setCategory,
    prep, setPrep, cook, setCook, steps, setSteps, mode, setMode, entered, setEntered,
    ingredients, upsert, remove, yieldOf, serving, save,
  };
}
