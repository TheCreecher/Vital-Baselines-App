import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { MindState } from '@/features/mind/types/mind';
import { STARTER_CONDITION_TAGS } from '@/features/mind/utils/mind-catalog';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const useMindStore = create<MindState>()(
  persist(
    (set, get) => ({
      entries: [],
      customTags: [],
      activeTags: {},
      addEntry: (e) => set({ entries: [...get().entries, { ...e, text: e.text.trim(), id: uid('jrnl'), createdAt: new Date().toISOString() }] }),
      updateEntry: (id, patch) =>
        set({ entries: get().entries.map((e) => (e.id === id ? { ...e, ...patch, text: patch.text.trim(), updatedAt: new Date().toISOString() } : e)) }),
      deleteEntry: (id) => set({ entries: get().entries.filter((e) => e.id !== id) }),
      toggleTag: (profileID, label) => {
        const cur = get().activeTags[profileID] ?? [];
        const next = cur.some((l) => same(l, label)) ? cur.filter((l) => !same(l, label)) : [...cur, label];
        set({ activeTags: { ...get().activeTags, [profileID]: next } });
      },
      addCustomTag: (profileID, label) => {
        const name = label.trim();
        if (!name) return false;
        const taken = [...STARTER_CONDITION_TAGS, ...get().customTags.filter((t) => t.profileID === profileID).map((t) => t.label)].some((l) => same(l, name));
        if (taken) return false;
        set({ customTags: [...get().customTags, { id: uid('tag'), profileID, label: name }] });
        return true;
      },
      deleteCustomTag: (id) => {
        const tag = get().customTags.find((t) => t.id === id);
        if (!tag) return;
        const cur = get().activeTags[tag.profileID] ?? [];
        set({
          customTags: get().customTags.filter((t) => t.id !== id),
          activeTags: { ...get().activeTags, [tag.profileID]: cur.filter((l) => !same(l, tag.label)) },
        });
      },
    }),
    { name: 'vl-mind', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

