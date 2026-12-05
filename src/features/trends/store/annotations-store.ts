import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AnnotationsState } from '@/features/trends/types/annotations';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export const useAnnotationsStore = create<AnnotationsState>()(
  persist(
    (set, get) => ({
      notes: [],
      addNote: (profileID, date, label) => set({ notes: [...get().notes, { id: uid('note'), profileID, date, label: label.trim() }] }),
      removeNote: (id) => set({ notes: get().notes.filter((n) => n.id !== id) }),
    }),
    { name: 'vl-annotations', storage: createJSONStorage(() => sqliteStorage) },
  ),
);
