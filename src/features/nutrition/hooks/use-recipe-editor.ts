import { useState } from 'react';

import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Recipe, RecipeIngredient } from '@/features/nutrition/types/nutrition';
import { perServing } from '@/features/nutrition/utils/recipe';
import { parseNumber, trimNumber } from '@/lib/units';

/** The recipe being edited, kept as a draft until Save. */
export function useRecipeEditor(profileID: string, recipe?: Recipe, pending?: RecipeIngredient | null) {
  const addRecipe = useNutritionStore((s) => s.addRecipe);
  const updateRecipe = useNutritionStore((s) => s.updateRecipe);
  const [name, setName] = useState(recipe?.name ?? '');
  const [servings, setServings] = useState(trimNumber(recipe?.servings ?? 1, 2));
  const [notes, setNotes] = useState(recipe?.notes ?? '');
  const [tags, setTags] = useState((recipe?.tags ?? []).join(', '));
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(() => [...(recipe?.ingredients ?? []), ...(pending ? [pending] : [])]);

  const yieldOf = Math.max(0.25, parseNumber(servings) ?? 1);
  const serving = perServing({ ingredients, servings: yieldOf });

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
    };
    if (recipe) {
      updateRecipe(recipe.id, input);
      return recipe.id;
    }
    return addRecipe(input);
  };

  return { name, setName, servings, setServings, notes, setNotes, tags, setTags, ingredients, upsert, remove, yieldOf, serving, save };
}
