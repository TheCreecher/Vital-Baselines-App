import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { OuraDay, WearablesState } from '@/features/wearables/types/wearables';
import { sqliteStorage } from '@/lib/db';

export const useWearablesStore = create<WearablesState>()(
  persist(
    (set, get) => ({
      days: [],
      imports: {},
      seeded: false,
      importDays: (profileID, incoming, files) => {
        const byDate = new Map<string, OuraDay>();
        const sample = get().imports[profileID]?.sample;
        for (const d of get().days) {
          if (d.profileID !== profileID || sample) continue;
          byDate.set(d.date, d);
        }
        for (const d of incoming) byDate.set(d.date, { ...byDate.get(d.date), ...d, profileID });
        const others = get().days.filter((d) => d.profileID !== profileID);
        set({
          days: [...others, ...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
          imports: { ...get().imports, [profileID]: { at: new Date().toISOString(), files, days: incoming.length } },
        });
        return incoming.length;
      },
      clearOura: (profileID) => {
        const imports = { ...get().imports };
        delete imports[profileID];
        set({ days: get().days.filter((d) => d.profileID !== profileID), imports });
      },
      seedSample: (profileID, days) =>
        set({
          seeded: true,
          days: [...get().days, ...days.map((d) => ({ ...d, profileID }))],
          imports: { ...get().imports, [profileID]: { at: new Date().toISOString(), files: 0, days: days.length, sample: true } },
        }),
    }),
    { name: 'vl-wearables', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export function ouraDays(days: OuraDay[], profileID: string): OuraDay[] {
  return days.filter((d) => d.profileID === profileID);
}
