import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSource, SavedMeal } from '@/features/nutrition/types/nutrition';
import { DRINK_SLOT } from '@/features/nutrition/utils/drinks';
import { scaleNutrients } from '@/features/nutrition/utils/scale';

const ML_PER_OZ = 29.5735;

/**
 * Logs a preset at a serving multiplier. A drink goes to the Drinks Tracker, a food to the slot
 * given. Returns the meal id.
 */
export function logPreset(saved: SavedMeal, slotID: string | undefined, at: Date, multiplier = 1, source: MealSource = 'repeat'): string {
  const by = multiplier > 0 ? multiplier : 1;
  const base = scaleNutrients(saved, 1);
  const n = scaleNutrients(saved, by);
  const meal = { ...n, profileID: saved.profileID, name: saved.name, image: saved.image, eatenAt: at.toISOString(), source };
  if (saved.drink) {
    const oz = saved.drink.volumeOz * by;
    return useNutritionStore.getState().addMeal({
      ...meal,
      slotID: DRINK_SLOT,
      drink: { ...saved.drink, volumeOz: Math.round(oz * 100) / 100 },
      serving: { label: 'drink', ml: oz > 0 ? Math.round(oz * ML_PER_OZ) : undefined, multiplier: by, base },
    });
  }
  return useNutritionStore.getState().addMeal({ ...meal, slotID: slotID ?? '', serving: { multiplier: by, base } });
}
