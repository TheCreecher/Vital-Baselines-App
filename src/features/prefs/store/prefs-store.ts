import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { sqliteStorage } from '@/lib/db';

export type ReportSection = 'body' | 'sleep' | 'fasting' | 'meds' | 'vision' | 'labs' | 'notes' | 'mental' | 'hydration';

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
  /** Default presets already added once; a deleted default stays deleted. */
  seededPresetIDs: string[];
  /** Mental health section: print journal entry text, not just counts. Off by default. */
  includeJournalText: boolean;
  setIncludeJournalText: (on: boolean) => void;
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
  notes: on.includes('notes'),
  mental: on.includes('mental'),
  hydration: on.includes('hydration'),
});

const ALL_ON = S(['body', 'sleep', 'fasting', 'meds', 'vision', 'labs', 'notes', 'mental', 'hydration']);
/** Presets that existed before seededPresetIDs was tracked. */
const LEGACY_SEEDED = ['primary', 'sleep', 'vision', 'labs'];

const fill = (saved: Partial<Record<ReportSection, boolean>> | undefined, base: Record<ReportSection, boolean>): Record<ReportSection, boolean> => {
  const out = { ...base };
  for (const k of Object.keys(base) as ReportSection[]) {
    if (typeof saved?.[k] === 'boolean') out[k] = saved[k] as boolean;
  }
  return out;
};

export const DEFAULT_PRESETS: VisitPreset[] = [
  { id: 'primary', name: 'Primary Care', sections: S(['body', 'sleep', 'fasting', 'meds', 'labs', 'hydration']) },
  { id: 'sleep', name: 'Sleep / PAP', sections: S(['sleep', 'body', 'meds']) },
  { id: 'vision', name: 'Vision', sections: S(['vision', 'meds']) },
  { id: 'labs', name: 'Labs', sections: S(['labs', 'fasting', 'meds']) },
  { id: 'psych', name: 'Psychiatry / Therapy', sections: S(['mental', 'sleep', 'meds', 'notes']) },
];

const newID = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set, get) => ({
      lockEnabled: false,
      sections: ALL_ON,
      presets: DEFAULT_PRESETS,
      activePresetID: null,
      seededPresetIDs: DEFAULT_PRESETS.map((p) => p.id),
      includeJournalText: false,
      setIncludeJournalText: (on) => set({ includeJournalText: on }),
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
        if (!p.presets) return { ...current, ...p, sections: fill(p.sections, ALL_ON), presets: DEFAULT_PRESETS, seededPresetIDs: DEFAULT_PRESETS.map((d) => d.id), activePresetID: p.activePresetID ?? null };
        const seeded = p.seededPresetIDs ?? LEGACY_SEEDED;
        const kept = p.presets.map((x) => {
          const def = DEFAULT_PRESETS.find((d) => d.id === x.id);
          const sections = fill(x.sections, def?.sections ?? S([]));
          // Hydration used to print inside Body, so a custom preset saved before the Hydration toggle keeps that output.
          if (!def && typeof x.sections?.hydration !== 'boolean') sections.hydration = sections.body;
          return { ...x, sections };
        });
        const added = DEFAULT_PRESETS.filter((d) => !seeded.includes(d.id) && !kept.some((x) => x.id === d.id));
        return {
          ...current,
          ...p,
          sections: fill(p.sections, ALL_ON),
          presets: [...kept, ...added],
          seededPresetIDs: Array.from(new Set([...seeded, ...DEFAULT_PRESETS.map((d) => d.id)])),
          includeJournalText: p.includeJournalText ?? false,
          activePresetID: p.activePresetID ?? null,
        };
      },
    },
  ),
);
