import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useDosesStore } from '@/features/doses/store/doses-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Profile, ProfilesState, Units } from '@/features/profile/types/profile';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export const DEFAULT_UNITS: Units = { weight: 'lb', length: 'in', fluid: 'oz', glucose: 'mgdl' };

/** The neutral label used only when someone skips naming their profile. */
export const DEFAULT_PROFILE_NAME = 'Default Profile';

/** Stands in while no profile exists yet (behind first-launch setup). Never saved. */
const FALLBACK_PROFILE: Profile = { id: 'p-none', name: DEFAULT_PROFILE_NAME, sex: 'custom', units: DEFAULT_UNITS, createdAt: '' };

export const useProfileStore = create<ProfilesState>()(
  persist(
    (set, get) => ({
      profiles: [],
      activeProfileID: '',
      seeded: false,
      setActive: (id) => set({ activeProfileID: id }),
      addProfile: (name, sex, units = DEFAULT_UNITS) => {
        const id = uid('p');
        const profile: Profile = { id, name: name.trim() || DEFAULT_PROFILE_NAME, sex, units, createdAt: new Date().toISOString() };
        set({ profiles: [...get().profiles, profile], activeProfileID: id });
        useNutritionStore.setState({
          slots: [
            ...useNutritionStore.getState().slots,
            { id: uid('s'), profileID: id, name: 'Meal 1', label: '', defaultMinutes: 8 * 60, order: 1 },
            { id: uid('s'), profileID: id, name: 'Meal 2', label: '', defaultMinutes: 13 * 60, order: 2 },
            { id: uid('s'), profileID: id, name: 'Meal 3', label: '', defaultMinutes: 18 * 60, order: 3 },
          ],
        });
        return id;
      },
      updateProfile: (id, patch) =>
        set({ profiles: get().profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) }),
      deleteProfile: (id) => {
        const rest = get().profiles.filter((p) => p.id !== id);
        if (rest.length === 0) return;
        const active = get().activeProfileID === id ? rest[0].id : get().activeProfileID;
        set({ profiles: rest, activeProfileID: active });
        useDosesStore.getState().clearProfile(id);
      },
      setUnit: (key, value) => {
        const id = get().activeProfileID;
        set({
          profiles: get().profiles.map((p) => (p.id === id ? { ...p, units: { ...p.units, [key]: value } } : p)),
        });
      },
      markSeeded: () => set({ seeded: true }),
    }),
    { name: 'vl-profiles', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export function useActiveProfile(): Profile {
  const profiles = useProfileStore((s) => s.profiles);
  const activeID = useProfileStore((s) => s.activeProfileID);
  return profiles.find((p) => p.id === activeID) ?? profiles[0] ?? FALLBACK_PROFILE;
}

/** The id new rows should be saved under, creating the neutral fallback profile if none exists yet. */
export function ensureProfileID(): string {
  const { profiles, activeProfileID, addProfile } = useProfileStore.getState();
  const found = profiles.find((p) => p.id === activeProfileID) ?? profiles[0];
  if (found) return found.id;
  return addProfile(DEFAULT_PROFILE_NAME, 'custom');
}

export function useUnits(): Units {
  return useActiveProfile().units;
}
