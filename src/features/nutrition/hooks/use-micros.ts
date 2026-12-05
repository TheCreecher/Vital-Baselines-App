import { MICROS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MicroDef } from '@/features/nutrition/types/nutrition';
import { useActiveProfile } from '@/features/profile/store/profile-store';

/** Built-in micros plus the active profile's custom ones. */
export function useMicros(): MicroDef[] {
  const profile = useActiveProfile();
  const custom = useNutritionStore((s) => s.customMicros);
  return [...MICROS, ...custom.filter((c) => c.profileID === profile.id)];
}
