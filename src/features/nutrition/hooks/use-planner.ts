import { useSelectedDay } from '@/features/day/hooks/use-selected-day';
import { useProfileSlots } from '@/features/nutrition/hooks/use-profile-slots';
import { sumNutrients, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot, Nutrients, PlannedMeal } from '@/features/nutrition/types/nutrition';
import { planTotal } from '@/features/nutrition/utils/recipe';
import { weekStart } from '@/features/nutrition/utils/planner';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useMeals } from '@/hooks/use-history';
import { addDays, dayKey } from '@/lib/dates';

export interface PlannerDay {
  key: string;
  date: Date;
  isToday: boolean;
  slots: { slot: MealSlot; items: PlannedMeal[] }[];
  /** Items whose slot no longer exists. */
  orphans: PlannedMeal[];
  count: number;
  /** Planned and logged items. Skipped ones are left out. */
  planned: Nutrients;
  /** Real meals recorded that day, the same totals Nutrition shows. */
  actual: Nutrients;
  hasActual: boolean;
}

const asMeal = (n: Nutrients) => ({ ...n, id: '', profileID: '', slotID: '', name: '', eatenAt: '' });

export function usePlanner() {
  const profile = useActiveProfile();
  const plans = useNutritionStore((s) => s.plans ?? []);
  const sel = useSelectedDay({ allowFuture: true });
  const start = weekStart(sel.date);
  const meals = useMeals(dayKey(start));
  const slots = useProfileSlots(profile.id);
  const today = dayKey(new Date());
  const mine = plans.filter((p) => p.profileID === profile.id);
  const myMeals = meals.filter((m) => m.profileID === profile.id);

  const days: PlannerDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const key = dayKey(date);
    const items = mine.filter((p) => p.date === key).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const known = new Set(slots.map((s) => s.id));
    const dayMeals = myMeals.filter((m) => dayKey(m.eatenAt) === key);
    return {
      key,
      date,
      isToday: key === today,
      slots: slots.map((slot) => ({ slot, items: items.filter((p) => p.slotID === slot.id) })),
      orphans: items.filter((p) => !known.has(p.slotID)),
      count: items.length,
      planned: sumNutrients(items.filter((p) => p.status !== 'skipped').map((p) => asMeal(planTotal(p)))),
      actual: sumNutrients(dayMeals),
      hasActual: dayMeals.length > 0,
    };
  });

  const shiftWeek = (by: number) => sel.shift(by * 7);
  const thisWeek = () => sel.setDay(sel.today);
  const isThisWeek = dayKey(start) === dayKey(weekStart(new Date()));

  return { profile, slots, days, start, selected: sel.key, shiftWeek, thisWeek, isThisWeek };
}
