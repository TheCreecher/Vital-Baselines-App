import { useEffect, useState } from 'react';

import { useCrisisStore } from '@/features/mind/store/crisis-store';
import { useMindStore } from '@/features/mind/store/mind-store';

export interface CrisisWatcherResult {
  /** True while the 988 card should be on screen. */
  active: boolean;
  /** Hides the card and records the dismissal toward the 2-dismiss cooldown. */
  dismiss: () => void;
}

/**
 * Watches the newest saved journal entry; when its text matches a crisis phrase
 * and the cooldown state allows, raises the 988 card once per entry.
 */
export function useCrisisWatcher(): CrisisWatcherResult {
  const newest = useMindStore((s) => s.entries[s.entries.length - 1]);
  const noteCrisisMatch = useCrisisStore((s) => s.noteCrisisMatch);
  const dismissCrisisCard = useCrisisStore((s) => s.dismissCrisisCard);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!newest) return;
    if (noteCrisisMatch(newest.id, newest.text)) setActive(true);
  }, [newest, noteCrisisMatch]);

  const dismiss = () => {
    setActive(false);
    dismissCrisisCard();
  };

  return { active, dismiss };
}
