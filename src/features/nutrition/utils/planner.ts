import type { MealSlot } from '@/features/nutrition/types/nutrition';

/** A dayKey (YYYY-MM-DD, local) back to local midnight. */
export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** Monday of the week holding d, at local midnight. */
export function weekStart(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const offset = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - offset);
  return x;
}

/** The slot's usual time on a planned day, never later than now (a logged meal can't be in the future). */
export function slotTimeOn(key: string, slot?: MealSlot): Date {
  const d = fromDayKey(key);
  const minutes = slot?.defaultMinutes ?? 12 * 60;
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  const now = new Date();
  return d > now ? now : d;
}
