import { create } from 'zustand';

import type { DayStoreState } from '@/features/day/types/day';

/** Kept in memory only: every launch starts on Today. */
export const useDayStore = create<DayStoreState>()((set) => ({
  day: null,
  setDay: (day) => set({ day }),
}));
