import type { LogEntry } from '@/features/log/types/log';
import { sectionByID } from '@/features/log/utils/catalog';
import { dayTotals, FLUIDS_KEY } from '@/features/log/utils/day-totals';
import type { DrinkDay, Meal, Targets } from '@/features/nutrition/types/nutrition';
import { DEFAULT_WATER_TARGET_OZ, waterPortion } from '@/features/nutrition/utils/drinks';
import { dayKey } from '@/lib/dates';

const HYDRATION_FIELDS = sectionByID('hydration')?.fields ?? [];

/**
 * A day's fluids: every drink logged in the Drinks Tracker plus the fluids saved in older Hydration
 * entries. Plain water typed there counts as water-based; its other fluids count toward the total only.
 */
export function drinkDay(meals: Meal[], entries: LogEntry[], profileID: string, day: string, exclude?: string): DrinkDay {
  const drinks = meals.filter((m) => m.profileID === profileID && m.drink && m.id !== exclude && dayKey(m.eatenAt) === day);
  const legacy = dayTotals(entries, {}, profileID, HYDRATION_FIELDS, day).combined;
  const legacyOz = typeof legacy[FLUIDS_KEY] === 'number' ? legacy[FLUIDS_KEY] : 0;
  const legacyWater = typeof legacy.fluid_water === 'number' ? legacy.fluid_water : 0;
  let totalOz = legacyOz;
  let waterOz = legacyWater;
  for (const m of drinks) {
    if (!m.drink) continue;
    totalOz += m.drink.volumeOz;
    waterOz += waterPortion(m.drink);
  }
  return { totalOz, waterOz, count: drinks.length, legacyOz };
}

export const waterTargetOz = (t: Targets | undefined) => t?.drinks?.waterOz ?? DEFAULT_WATER_TARGET_OZ;

/** Drinks of a day, newest first. */
export function drinksOn(meals: Meal[], profileID: string, day: string): Meal[] {
  return meals.filter((m) => m.profileID === profileID && m.drink && dayKey(m.eatenAt) === day).sort((a, b) => b.eatenAt.localeCompare(a.eatenAt));
}
