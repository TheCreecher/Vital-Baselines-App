import { useState } from 'react';

import { loggingStreak, profileEntries, useDraft, useLogStore } from '@/features/log/store/log-store';
import { quickForm, type QuickFormID } from '@/features/log/utils/quick-forms';
import { latestMealAt, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useSelectedDay } from '@/features/day/hooks/use-selected-day';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { latestArchivedMealAt } from '@/lib/archive';
import { useNow } from '@/hooks/use-now';

export function useLogScreen() {
  const profile = useActiveProfile();
  const allEntries = useLogStore((s) => s.entries);
  const saveDraft = useLogStore((s) => s.saveDraft);
  const markCelebrated = useLogStore((s) => s.markCelebrated);
  const meals = useNutritionStore((s) => s.meals);
  const draft = useDraft(profile.id);
  const now = useNow();
  const day = useSelectedDay();
  const [celebrate, setCelebrate] = useState<number | null>(null);

  const entries = profileEntries(allEntries, profile.id);
  // A time picked in Session context wins; otherwise a past day on the Date Bar saves at noon that day.
  const measuredAt = draft.measuredAt ?? (day.isToday ? null : day.defaultAt().toISOString());
  const at = measuredAt ? new Date(measuredAt).getTime() : now;
  const lastMeal = latestMealAt(meals, profile.id, at) ?? (day.isToday ? latestArchivedMealAt(profile.id) : undefined);

  /** Runs after every successful save so any form can earn the 7-day celebration. */
  const afterSave = () => {
    const streak = loggingStreak(profileEntries(useLogStore.getState().entries, profile.id));
    if (streak < 7 || useLogStore.getState().celebratedStreak[profile.id]) return;
    markCelebrated(profile.id);
    setCelebrate(streak);
  };

  /** Saves one Quick Log form. Session context (sleep, wake, bedtime) rides along with the first save that day. */
  const saveForm = (form: QuickFormID, keys: string[]): boolean => {
    const def = quickForm(form);
    if (!saveDraft(profile.id, { keys, tags: def.tags, session: true, section: def.section, lastMealFallback: lastMeal, defaultAt: measuredAt ?? undefined })) return false;
    afterSave();
    return true;
  };

  return { profile, entries, draft: { ...draft, measuredAt }, day, now, lastMeal, saveForm, celebrate, dismissCelebrate: () => setCelebrate(null) };
}
