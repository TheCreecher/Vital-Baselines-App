import { Alert } from 'react-native';

import { findSavedByName, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { SavedMeal, SaveMode } from '@/features/nutrition/types/nutrition';

/** Asks what to do when the library already has a preset of this name. Null means Cancel. */
export function askSaveMode(name: string): Promise<SaveMode | null> {
  return new Promise((resolve) => {
    Alert.alert(
      'Replace or keep both?',
      `"${name}" is already in your Saved Library. Replace it with this one, or keep both and save this as a copy.`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Keep both', onPress: () => resolve('keep') },
        { text: 'Replace', style: 'destructive', onPress: () => resolve('replace') },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

/** Saves one preset, asking first when its name is taken. Returns the id, or null when cancelled. */
export async function savePreset(preset: Omit<SavedMeal, 'id'>): Promise<string | null> {
  const same = findSavedByName(useNutritionStore.getState().saved, preset.profileID, preset.name);
  if (!same) return useNutritionStore.getState().addSaved(preset, 'keep');
  const mode = await askSaveMode(same.name);
  if (!mode) return null;
  return useNutritionStore.getState().addSaved(preset, mode);
}

/** Saves several presets one after another, asking for each taken name. Returns how many were saved. */
export async function savePresets(presets: Omit<SavedMeal, 'id'>[]): Promise<number> {
  let saved = 0;
  for (const p of presets) {
    const id = await savePreset(p);
    if (id) saved++;
  }
  return saved;
}

/** Saves a logged meal to the library, asking first when its name is taken. */
export async function saveMealAsPreset(mealID: string, profileID: string, name: string): Promise<boolean> {
  const same = findSavedByName(useNutritionStore.getState().saved, profileID, name);
  if (!same) {
    useNutritionStore.getState().saveMealAsSaved(mealID, 'keep');
    return true;
  }
  const mode = await askSaveMode(same.name);
  if (!mode) return false;
  useNutritionStore.getState().saveMealAsSaved(mealID, mode);
  return true;
}
