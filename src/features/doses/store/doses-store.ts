import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { DoseMark, DoseState, DosesState } from '@/features/doses/types/doses';
import { hotCutoff, removeArchivedWhere } from '@/lib/archive';
import { sqliteStorage } from '@/lib/db';

const same = (m: DoseMark, medID: string, day: string, slot: string) => m.medID === medID && m.day === day && m.slot === slot;

export const useDosesStore = create<DosesState>()(
  persist(
    (set, get) => ({
      marks: [],
      setMark: ({ medID, profileID, day, slot, state }) => {
        if (day < hotCutoff()) removeArchivedWhere<DoseMark>('marks', (m) => same(m, medID, day, slot));
        const rest = get().marks.filter((m) => !same(m, medID, day, slot));
        if (state === 'unmarked') {
          set({ marks: rest });
          return;
        }
        set({ marks: [...rest, { medID, profileID, day, slot, state, at: new Date().toISOString() }] });
      },
      clearMed: (medID) => {
        removeArchivedWhere<DoseMark>('marks', (m) => m.medID === medID);
        set({ marks: get().marks.filter((m) => m.medID !== medID) });
      },
      clearProfile: (profileID) => {
        removeArchivedWhere<DoseMark>('marks', (m) => m.profileID === profileID);
        set({ marks: get().marks.filter((m) => m.profileID !== profileID) });
      },
    }),
    { name: 'vl-doses', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export function markState(marks: DoseMark[], medID: string, day: string, slot: string): DoseState {
  return marks.find((m) => same(m, medID, day, slot))?.state ?? 'unmarked';
}
