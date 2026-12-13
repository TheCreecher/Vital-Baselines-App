import { useState } from 'react';

import { latestMealAt, netCarbs, sumNutrients, useNutritionStore, DEFAULT_TARGETS } from '@/features/nutrition/store/nutrition-store';
import type { Meal, MealSlot, Nutrients } from '@/features/nutrition/types/nutrition';
import { fiberOf } from '@/features/nutrition/utils/net-carbs';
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

export function startOfDayDate(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

export function shiftDay(d: Date, by: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + by);
  return startOfDayDate(out);
}

/**
 * When a meal logged "now" on a chosen day happened: the current moment for today, the slot's usual
 * time on a past day, and never later than now.
 */
export function timeOnDay(day: Date, slot?: MealSlot): Date {
  if (dayKey(day) === dayKey(new Date())) return new Date();
  const d = startOfDayDate(day);
  const minutes = slot?.defaultMinutes ?? 12 * 60;
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}

/** The last distinct meals by name, newest first. */
export function recentDistinct(meals: Meal[], limit = 10): Meal[] {
  const seen = new Set<string>();
  const out: Meal[] = [];
  for (const m of [...meals].sort((a, b) => b.eatenAt.localeCompare(a.eatenAt))) {
    const key = m.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(m);
    if (out.length === limit) break;
  }
  return out;
}

export function useNutritionScreen() {
  const profile = useActiveProfile();
  const meals = useNutritionStore((s) => s.meals);
  const slots = useNutritionStore((s) => s.slots);
  const saved = useNutritionStore((s) => s.saved);
  const targetsMap = useNutritionStore((s) => s.targets);
  const rule = useNutritionStore((s) => s.netCarbRule);
  const addMeal = useNutritionStore((s) => s.addMeal);
  const [day, setDayState] = useState(() => startOfDayDate(new Date()));
  const targets = targetsMap[profile.id] ?? DEFAULT_TARGETS;
  const selected = dayKey(day);
  const isToday = selected === dayKey(new Date());

  const setDay = (d: Date) => {
    const next = startOfDayDate(d);
    const today = startOfDayDate(new Date());
    setDayState(next > today ? today : next);
  };

  const mine = meals.filter((m) => m.profileID === profile.id);
  const ofDay = mine.filter((m) => dayKey(m.eatenAt) === selected);
  const total = sumNutrients(ofDay);

  const slotViews: SlotView[] = slots
    .filter((s) => s.profileID === profile.id)
    .sort((a, b) => a.order - b.order)
    .map((slot) => {
      const inSlot = mine.filter((m) => m.slotID === slot.id).sort((a, b) => b.eatenAt.localeCompare(a.eatenAt));
      return {
        slot,
        meals: inSlot.filter((m) => dayKey(m.eatenAt) === selected).reverse(),
        last: inSlot.find((m) => dayKey(m.eatenAt) !== selected),
      };
    });

  const logFromNutrients = (slot: MealSlot, name: string, n: Nutrients, image?: Meal['image']) =>
    addMeal({ ...n, micros: { ...n.micros }, name, image, profileID: profile.id, slotID: slot.id, eatenAt: timeOnDay(day, slot).toISOString() });

  const repeatMeal = (m: Meal, slot?: MealSlot) => {
    const { id: _id, eatenAt: _at, createdAt: _c, updatedAt: _u, flags, ...rest } = m;
    const target = slot ?? slots.find((s) => s.id === m.slotID);
    return addMeal({
      ...rest,
      micros: { ...m.micros },
      slotID: target?.id ?? m.slotID,
      source: 'repeat',
      flags: flags?.filter((f) => f === 'rough'),
      eatenAt: timeOnDay(day, target).toISOString(),
    });
  };

  const repeatLast = (view: SlotView): boolean => {
    if (!view.last) return false;
    repeatMeal(view.last, view.slot);
    return true;
  };

  return {
    profile,
    targets,
    total,
    rule,
    net: netCarbs(total, rule),
    fiber: fiberOf(total),
    slotViews,
    // Saved and recent drinks live in the Drinks Tracker; the food lists stay food.
    saved: saved.filter((s) => s.profileID === profile.id && !s.drink),
    recent: recentDistinct(mine.filter((m) => !m.drink)),
    savedDrinks: saved.filter((s) => s.profileID === profile.id && s.drink),
    recentDrinks: recentDistinct(mine.filter((m) => m.drink), 8),
    lastMealAt: latestMealAt(meals, profile.id),
    day,
    isToday,
    setDay,
    timeOnDay: (slot?: MealSlot) => timeOnDay(day, slot),
    logFromNutrients,
    repeatMeal,
    repeatLast,
  };
}
