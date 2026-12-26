import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CrisisState } from '@/features/mind/utils/crisis-state';
import {
  emptyCrisisState,
  matchCrisis,
  recordCrisisDismissal,
  recordCrisisHandled,
  shouldShowCrisis,
  pruneCrisis,
} from '@/features/mind/utils/crisis-state';
import { sqliteStorage } from '@/lib/db';

interface CrisisStoreState {
  crisis: CrisisState;
  /** Checks a saved row's text (journal entry or log entry); returns the matched phrase when the card may show. */
  noteCrisisMatch: (rowID: string, text: string) => string | undefined;
  dismissCrisisCard: () => void;
  pruneIfDue: () => void;
}

export const useCrisisStore = create<CrisisStoreState>()(
  persist(
    (set, get) => ({
      crisis: emptyCrisisState(),
      noteCrisisMatch: (rowID, text) => {
        const match = matchCrisis(text);
        if (!match.hit || !match.phrase) return undefined;
        const now = Date.now();
        const { crisis } = get();
        if (!shouldShowCrisis(crisis, rowID, now)) return undefined;
        set({ crisis: recordCrisisHandled(crisis, rowID) });
        return match.phrase;
      },
      dismissCrisisCard: () => set({ crisis: recordCrisisDismissal(get().crisis) }),
      pruneIfDue: () => set({ crisis: pruneCrisis(get().crisis) }),
    }),
    { name: 'vl-crisis', storage: createJSONStorage(() => sqliteStorage) },
  ),
);
