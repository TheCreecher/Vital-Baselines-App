import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useActiveProfile } from '@/features/profile/store/profile-store';
import type { SelectionState } from '@/features/selection/types/selection';
import { sqliteStorage } from '@/lib/db';

export const useSelectionStore = create<SelectionState>()(
  persist(
    (set, get) => ({
      byProfile: {},
      setKeys: (profileID, keys) => set({ byProfile: { ...get().byProfile, [profileID]: Array.from(new Set(keys)) } }),
      setMany: (profileID, keys, on) => {
        const cur = get().byProfile[profileID] ?? [];
        const next = on ? Array.from(new Set([...cur, ...keys])) : cur.filter((k) => !keys.includes(k));
        set({ byProfile: { ...get().byProfile, [profileID]: next } });
      },
      toggle: (profileID, key) => {
        const cur = get().byProfile[profileID] ?? [];
        const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
        set({ byProfile: { ...get().byProfile, [profileID]: next } });
      },
      enable: (profileID, keys) => {
        const cur = get().byProfile[profileID];
        if (!cur) return;
        set({ byProfile: { ...get().byProfile, [profileID]: Array.from(new Set([...cur, ...keys])) } });
      },
    }),
    { name: 'vl-selection', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export interface Selection {
  /** False for profiles made before the picker existed: everything shows. */
  active: boolean;
  isOn: (key: string) => boolean;
  keys: string[];
}

export function makeSelection(keys: string[] | undefined): Selection {
  return { active: keys !== undefined, keys: keys ?? [], isOn: (key) => keys === undefined || keys.includes(key) };
}

export function useSelection(): Selection {
  const profile = useActiveProfile();
  const keys = useSelectionStore((s) => s.byProfile[profile.id]);
  return makeSelection(keys);
}
