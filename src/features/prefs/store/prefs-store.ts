import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { sqliteStorage } from '@/lib/db';

export type ReportSection = 'body' | 'sleep' | 'fasting' | 'meds' | 'vision' | 'labs';

export interface VisitPreset {
  id: string;
  name: string;
  sections: Record<ReportSection, boolean>;
}

interface PrefsState {
  lockEnabled: boolean;
  sections: Record<ReportSection, boolean>;
  presets: VisitPreset[];
  activePresetID: string | null;
  setLock: (on: boolean) => void;
  toggleSection: (s: ReportSection) => void;
  applyPreset: (id: string) => void;
  createPreset: (name: string) => void;
  savePreset: (id: string) => void;
  renamePreset: (id: string, name: string) => void;
  duplicatePreset: (id: string) => void;
  deletePreset: (id: string) => void;
}

const S = (on: ReportSection[]): Record<ReportSection, boolean> => ({
  body: on.includes('body'),
  sleep: on.includes('sleep'),
  fasting: on.includes('fasting'),
  meds: on.includes('meds'),
  vision: on.includes('vision'),
  labs: on.includes('labs'),
});

export const DEFAULT_PRESETS: VisitPreset[] = [
  { id: 'primary', name: 'Primary Care', sections: S(['body', 'sleep', 'fasting', 'meds', 'labs']) },
  { id: 'sleep', name: 'Sleep / PAP', sections: S(['sleep', 'body', 'meds']) },
  { id: 'vision', name: 'Vision', sections: S(['vision', 'meds']) },
  { id: 'labs', name: 'Labs', sections: S(['labs', 'fasting', 'meds']) },
];

const newID = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set, get) => ({
      lockEnabled: false,
      sections: { body: true, sleep: true, fasting: true, meds: true, vision: true, labs: true },
      presets: DEFAULT_PRESETS,
      activePresetID: null,
      setLock: (on) => set({ lockEnabled: on }),
      toggleSection: (s) => set({ sections: { ...get().sections, [s]: !get().sections[s] } }),
      applyPreset: (id) => {
        const p = get().presets.find((x) => x.id === id);
        if (!p) return;
        set({ sections: { ...p.sections }, activePresetID: id });
      },
      createPreset: (name) => {
        const id = newID();
        set({ presets: [...get().presets, { id, name, sections: { ...get().sections } }], activePresetID: id });
      },
      savePreset: (id) => set({ presets: get().presets.map((p) => (p.id === id ? { ...p, sections: { ...get().sections } } : p)) }),
      renamePreset: (id, name) => set({ presets: get().presets.map((p) => (p.id === id ? { ...p, name } : p)) }),
      duplicatePreset: (id) => {
        const p = get().presets.find((x) => x.id === id);
        if (!p) return;
        const copy = { id: newID(), name: `${p.name} copy`, sections: { ...p.sections } };
        set({ presets: [...get().presets, copy], activePresetID: copy.id, sections: { ...copy.sections } });
      },
      deletePreset: (id) => set({ presets: get().presets.filter((p) => p.id !== id), activePresetID: get().activePresetID === id ? null : get().activePresetID }),
    }),
    {
      name: 'vl-prefs',
      storage: createJSONStorage(() => sqliteStorage),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PrefsState>;
        return { ...current, ...p, presets: p.presets ?? DEFAULT_PRESETS, activePresetID: p.activePresetID ?? null };
      },
    },
  ),
);
