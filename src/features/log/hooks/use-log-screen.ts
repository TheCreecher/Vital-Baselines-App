import { useState } from 'react';

import { loggingStreak, profileEntries, useDraft, useLogStore } from '@/features/log/store/log-store';
import type { SectionID } from '@/features/log/types/log';
import { sectionDraftKeys, sectionHasDraft } from '@/features/log/utils/section-draft';
import { latestMealAt, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useNow } from '@/hooks/use-now';

export function useLogScreen() {
  const profile = useActiveProfile();
  const allEntries = useLogStore((s) => s.entries);
  const saveDraft = useLogStore((s) => s.saveDraft);
  const saveSectionDraft = useLogStore((s) => s.saveSection);
  const customFields = useLogStore((s) => s.customFields);
  const markCelebrated = useLogStore((s) => s.markCelebrated);
  const meals = useNutritionStore((s) => s.meals);
  const draft = useDraft(profile.id);
  const now = useNow();
  const [celebrate, setCelebrate] = useState<number | null>(null);

  const entries = profileEntries(allEntries, profile.id);
  const lastMeal = latestMealAt(meals, profile.id, draft.measuredAt ? new Date(draft.measuredAt).getTime() : now);
  const hasData = Object.keys(draft.values).length > 0 || draft.tags.length > 0 || draft.sleepHours !== undefined;

  /** Runs after every successful save, master or per-section, so either one can earn the 7-day celebration. */
  const afterSave = () => {
    const streak = loggingStreak(profileEntries(useLogStore.getState().entries, profile.id));
    if (streak < 7 || useLogStore.getState().celebratedStreak[profile.id]) return;
    markCelebrated(profile.id);
    setCelebrate(streak);
  };

  const save = (): boolean => {
    if (!saveDraft(profile.id, lastMeal)) return false;
    afterSave();
    return true;
  };

  const saveSection = (sectionID: SectionID): boolean => {
    const keys = sectionDraftKeys(useLogStore.getState().drafts[profile.id] ?? draft, sectionID, profile.id, customFields);
    if (!saveSectionDraft(profile.id, sectionID, keys, lastMeal)) return false;
    afterSave();
    return true;
  };

  const sectionHasData = (sectionID: SectionID) => sectionHasDraft(draft, sectionID, profile.id, customFields);

  return { profile, entries, draft, now, lastMeal, hasData, save, saveSection, sectionHasData, celebrate, dismissCelebrate: () => setCelebrate(null) };
}
