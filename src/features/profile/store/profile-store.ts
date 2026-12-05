import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Profile, ProfilesState, Units } from '@/features/profile/types/profile';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export const DEFAULT_UNITS: Units = { weight: 'lb', length: 'in', fluid: 'oz', glucose: 'mgdl' };

export const SEED_PROFILE_ID = 'p-michael';

const michael: Profile = {
  id: SEED_PROFILE_ID,
  name: 'Michael',
  sex: 'male',
  units: DEFAULT_UNITS,
  createdAt: new Date().toISOString(),
};

export const useProfileStore = create<ProfilesState>()(
  persist(
    (set, get) => ({
      profiles: [michael],
      activeProfileID: SEED_PROFILE_ID,
      seeded: false,
      setActive: (id) => set({ activeProfileID: id }),
      addProfile: (name, sex) => {
        const id = uid('p');
        const profile: Profile = { id, name, sex, units: DEFAULT_UNITS, createdAt: new Date().toISOString() };
        set({ profiles: [...get().profiles, profile], activeProfileID: id });
        return id;
      },
      updateProfile: (id, patch) =>
        set({ profiles: get().profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) }),
      deleteProfile: (id) => {
        const rest = get().profiles.filter((p) => p.id !== id);
        if (rest.length === 0) return;
        const active = get().activeProfileID === id ? rest[0].id : get().activeProfileID;
        set({ profiles: rest, activeProfileID: active });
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
  return profiles.find((p) => p.id === activeID) ?? profiles[0];
}

export function useUnits(): Units {
  return useActiveProfile().units;
}
