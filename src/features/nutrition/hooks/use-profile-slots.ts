import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot } from '@/features/nutrition/types/nutrition';

/** The profile's meal slots in their set order. */
export function useProfileSlots(profileID: string): MealSlot[] {
  const slots = useNutritionStore((s) => s.slots);
  return slots.filter((s) => s.profileID === profileID).sort((a, b) => a.order - b.order);
}

/** The slot whose usual time most recently passed on the clock, else the first. */
export function slotForNow(slots: MealSlot[], at: Date = new Date()): MealSlot | undefined {
  const minutes = at.getHours() * 60 + at.getMinutes();
  const passed = slots.filter((s) => s.defaultMinutes <= minutes).sort((a, b) => b.defaultMinutes - a.defaultMinutes);
  return passed[0] ?? slots[0];
}
