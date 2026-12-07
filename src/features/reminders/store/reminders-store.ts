import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { RemindersState } from '@/features/reminders/types/reminders';
import { nextDue } from '@/features/reminders/utils/due';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export const useRemindersStore = create<RemindersState>()(
  persist(
    (set, get) => ({
      reminders: [],
      addReminder: (r) => {
        const id = uid('rm');
        set({ reminders: [...get().reminders, { ...r, id, createdAt: new Date().toISOString() }] });
        return id;
      },
      updateReminder: (id, patch) => set({ reminders: get().reminders.map((r) => (r.id === id ? { ...r, ...patch, id: r.id } : r)) }),
      deleteReminder: (id) => set({ reminders: get().reminders.filter((r) => r.id !== id) }),
      markDone: (id) =>
        set({
          reminders: get().reminders.map((r) => {
            if (r.id !== id) return r;
            if (r.repeatDays && r.repeatDays > 0) return { ...r, dueAt: nextDue(r, Date.now()) };
            return { ...r, doneAt: new Date().toISOString() };
          }),
        }),
      reopen: (id) => set({ reminders: get().reminders.map((r) => (r.id === id ? { ...r, doneAt: undefined } : r)) }),
      unlinkClinician: (clinicianID) => set({ reminders: get().reminders.map((r) => (r.clinicianID === clinicianID ? { ...r, clinicianID: undefined } : r)) }),
      purgeProfile: (profileID) => set({ reminders: get().reminders.filter((r) => r.profileID !== profileID) }),
      keepProfiles: (ids) => set({ reminders: get().reminders.filter((r) => ids.includes(r.profileID)) }),
    }),
    { name: 'vl-reminders', storage: createJSONStorage(() => sqliteStorage) },
  ),
);
