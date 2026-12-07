import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CliniciansState } from '@/features/clinicians/types/clinicians';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export const SPECIALIZATIONS = [
  'Primary Care',
  'Cardiologist',
  'Endocrinologist',
  'Neurologist',
  'Psychiatrist',
  'Therapist',
  'Sleep Medicine',
  'Optometrist',
  'Ophthalmologist',
  'Dentist',
  'Dermatologist',
  'Gastroenterologist',
  'Nephrologist',
  'Pulmonologist',
  'Orthopedics',
  'Physical Therapy',
  'Dietitian',
  'Pharmacist',
];

export const MODE_LABEL = { in_person: 'In person', virtual: 'Virtual', both: 'In person & virtual' } as const;

export const useCliniciansStore = create<CliniciansState>()(
  persist(
    (set, get) => ({
      clinicians: [],
      addClinician: (c) => {
        const id = uid('cl');
        set({ clinicians: [...get().clinicians, { ...c, id, createdAt: new Date().toISOString() }] });
        return id;
      },
      updateClinician: (id, patch) => set({ clinicians: get().clinicians.map((c) => (c.id === id ? { ...c, ...patch, id: c.id } : c)) }),
      deleteClinician: (id) => {
        set({ clinicians: get().clinicians.filter((c) => c.id !== id) });
        useRemindersStore.getState().unlinkClinician(id);
      },
      purgeProfile: (profileID) => set({ clinicians: get().clinicians.filter((c) => c.profileID !== profileID) }),
      keepProfiles: (ids) => set({ clinicians: get().clinicians.filter((c) => ids.includes(c.profileID)) }),
    }),
    { name: 'vl-clinicians', storage: createJSONStorage(() => sqliteStorage) },
  ),
);
