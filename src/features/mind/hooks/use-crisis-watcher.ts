import { useEffect, useState } from 'react';

import { useLogStore } from '@/features/log/store/log-store';
import { useCrisisStore } from '@/features/mind/store/crisis-store';
import { useMindStore } from '@/features/mind/store/mind-store';
import { logEntryText } from '@/features/mind/utils/crisis-state';

export interface CrisisWatcherResult {
  /** True while the 988 card should be on screen. */
  active: boolean;
  /** Hides the card and records the dismissal toward the 2-dismiss cooldown. */
  dismiss: () => void;
}

/**
 * Watches the newest saved journal entry and the newest saved log entry (whichever
 * is newer by createdAt); when its text matches a crisis phrase and the cooldown
 * state allows, raises the 988 card once per row, honoring the cooldown.
 */
export function useCrisisWatcher(): CrisisWatcherResult {
  const newestJournal = useMindStore((s) => s.entries[s.entries.length - 1]);
  const newestLog = useLogStore((s) => s.entries[s.entries.length - 1]);
  const noteCrisisMatch = useCrisisStore((s) => s.noteCrisisMatch);
  const dismissCrisisCard = useCrisisStore((s) => s.dismissCrisisCard);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const cands: { id: string; at: number; text: string }[] = [];
    if (newestJournal) cands.push({ id: newestJournal.id, at: new Date(newestJournal.createdAt).getTime(), text: newestJournal.text });
    if (newestLog) cands.push({ id: newestLog.id, at: new Date(newestLog.updatedAt ?? newestLog.createdAt ?? newestLog.measuredAt).getTime(), text: logEntryText(newestLog.values) });
    if (cands.length === 0) return;
    const newest = cands.sort((a, b) => b.at - a.at)[0];
    if (noteCrisisMatch(newest.id, newest.text)) setActive(true);
  }, [newestJournal, newestLog, noteCrisisMatch]);

  const dismiss = () => {
    setActive(false);
    dismissCrisisCard();
  };

  return { active, dismiss };
}
