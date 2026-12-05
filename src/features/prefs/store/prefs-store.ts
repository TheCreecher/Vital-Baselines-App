import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { sqliteStorage } from '@/lib/db';

export type ReportSection = 'body' | 'sleep' | 'fasting' | 'meds' | 'vision' | 'labs';

interface PrefsState {
  lockEnabled: boolean;
  sections: Record<ReportSection, boolean>;
  setLock: (on: boolean) => void;
  toggleSection: (s: ReportSection) => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set, get) => ({
      lockEnabled: false,
      sections: { body: true, sleep: true, fasting: true, meds: true, vision: true, labs: true },
      setLock: (on) => set({ lockEnabled: on }),
      toggleSection: (s) => set({ sections: { ...get().sections, [s]: !get().sections[s] } }),
    }),
    { name: 'vl-prefs', storage: createJSONStorage(() => sqliteStorage) },
  ),
);
