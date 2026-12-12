import { useLabsStore } from '@/features/labs/store/labs-store';
import { useLogStore } from '@/features/log/store/log-store';
import { MICROS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useProfileStore } from '@/features/profile/store/profile-store';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { legacyKeys } from '@/features/selection/utils/pick-catalog';
import { useSettingsStore } from '@/features/settings/store/settings-store';

/**
 * Give a profile made before the picker existed an explicit selection, so a single metric can be
 * hidden. extra keys are turned on too (things the profile was already seeing).
 */
export function seedSelection(extra: string[] = []) {
  const { activeProfileID } = useProfileStore.getState();
  const store = useSelectionStore.getState();
  if (store.byProfile[activeProfileID]) return;
  const micros = [...MICROS, ...useNutritionStore.getState().customMicros.filter((m) => m.profileID === activeProfileID)];
  const base = legacyKeys(activeProfileID, useSettingsStore.getState().purposes, useLogStore.getState().customFields, useLabsStore.getState().customMarkers, micros);
  store.setKeys(activeProfileID, [...base, ...extra]);
}
