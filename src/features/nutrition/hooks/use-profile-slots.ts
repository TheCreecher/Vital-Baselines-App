import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot } from '@/features/nutrition/types/nutrition';

/** The profile's meal slots in their set order. */
export function useProfileSlots(profileID: string): MealSlot[] {
  const slots = useNutritionStore((s) => s.slots);
  return slots.filter((s) => s.profileID === profileID).sort((a, b) => a.order - b.order);
}
