import { latestMealAt, netCarbs, sumNutrients, useNutritionStore, DEFAULT_TARGETS } from '@/features/nutrition/store/nutrition-store';
import type { Meal, MealSlot, Nutrients } from '@/features/nutrition/types/nutrition';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { dayKey } from '@/lib/dates';

export interface SlotView {
  slot: MealSlot;
  meals: Meal[];
  last?: Meal;
}

export function slotTimeToday(slot: MealSlot): Date {
  const d = new Date();
  d.setHours(Math.floor(slot.defaultMinutes / 60), slot.defaultMinutes % 60, 0, 0);
  return d;
}

export function useNutritionScreen() {
  const profile = useActiveProfile();
  const meals = useNutritionStore((s) => s.meals);
  const slots = useNutritionStore((s) => s.slots);
  const saved = useNutritionStore((s) => s.saved);
  const targetsMap = useNutritionStore((s) => s.targets);
  const addMeal = useNutritionStore((s) => s.addMeal);
  const targets = targetsMap[profile.id] ?? DEFAULT_TARGETS;
  const today = dayKey(new Date());

  const mine = meals.filter((m) => m.profileID === profile.id);
  const todays = mine.filter((m) => dayKey(m.eatenAt) === today);
  const total = sumNutrients(todays);

  const slotViews: SlotView[] = slots
    .filter((s) => s.profileID === profile.id)
    .sort((a, b) => a.order - b.order)
    .map((slot) => {
      const inSlot = mine.filter((m) => m.slotID === slot.id).sort((a, b) => b.eatenAt.localeCompare(a.eatenAt));
      return {
        slot,
        meals: inSlot.filter((m) => dayKey(m.eatenAt) === today).reverse(),
        last: inSlot.find((m) => dayKey(m.eatenAt) !== today),
      };
    });

  const logFromNutrients = (slot: MealSlot, name: string, n: Nutrients, image?: Meal['image']) => {
    const at = new Date();
    return addMeal({ ...n, micros: { ...n.micros }, name, image, profileID: profile.id, slotID: slot.id, eatenAt: at.toISOString() });
  };

  const repeatLast = (view: SlotView): boolean => {
    if (!view.last) return false;
    const { id: _id, eatenAt: _at, ...rest } = view.last;
    addMeal({ ...rest, eatenAt: new Date().toISOString() });
    return true;
  };

  return {
    profile,
    targets,
    total,
    net: netCarbs(total),
    fiber: total.fiberSoluble + total.fiberInsoluble,
    slotViews,
    saved: saved.filter((s) => s.profileID === profile.id),
    lastMealAt: latestMealAt(meals, profile.id),
    logFromNutrients,
    repeatLast,
  };
}
