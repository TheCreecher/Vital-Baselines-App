import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { SavedMeal } from '@/features/nutrition/types/nutrition';
import { DRINK_SLOT } from '@/features/nutrition/utils/drinks';
import { scaleNutrients } from '@/features/nutrition/utils/scale';

const ML_PER_OZ = 29.5735;

/** Logs one serving of a preset. A drink goes to the Drinks Tracker, a food to the slot given. Returns the meal id. */
export function logPreset(saved: SavedMeal, slotID: string | undefined, at: Date): string {
  const n = scaleNutrients(saved, 1);
  const base = { ...n, profileID: saved.profileID, name: saved.name, image: saved.image, eatenAt: at.toISOString(), source: 'repeat' as const };
  if (saved.drink) {
    const oz = saved.drink.volumeOz;
    return useNutritionStore.getState().addMeal({
      ...base,
      slotID: DRINK_SLOT,
      drink: { ...saved.drink },
      serving: { label: 'drink', ml: oz > 0 ? Math.round(oz * ML_PER_OZ) : undefined, multiplier: 1, base: n },
    });
  }
  return useNutritionStore.getState().addMeal({ ...base, slotID: slotID ?? '', serving: { multiplier: 1 } });
}
