import { useState } from 'react';

import { loggingStreak, profileEntries, useDraft, useLogStore } from '@/features/log/store/log-store';
import { latestMealAt, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useNow } from '@/hooks/use-now';

export function useLogScreen() {
  const profile = useActiveProfile();
  const allEntries = useLogStore((s) => s.entries);
  const saveDraft = useLogStore((s) => s.saveDraft);
  const celebrated = useLogStore((s) => s.celebratedStreak[profile.id] ?? false);
  const markCelebrated = useLogStore((s) => s.markCelebrated);
  const meals = useNutritionStore((s) => s.meals);
  const draft = useDraft(profile.id);
  const now = useNow();
  const [celebrate, setCelebrate] = useState<number | null>(null);

  const entries = profileEntries(allEntries, profile.id);
  const lastMeal = latestMealAt(meals, profile.id, draft.measuredAt ? new Date(draft.measuredAt).getTime() : now);
  const hasData = Object.keys(draft.values).length > 0 || draft.tags.length > 0 || draft.sleepHours !== undefined;

  const save = (): boolean => {
    const entry = saveDraft(profile.id, lastMeal);
    if (!entry) return false;
    const streak = loggingStreak(profileEntries(useLogStore.getState().entries, profile.id));
    if (streak >= 7 && !celebrated) {
      markCelebrated(profile.id);
      setCelebrate(streak);
    }
    return true;
  };

  return { profile, entries, draft, now, lastMeal, hasData, save, celebrate, dismissCelebrate: () => setCelebrate(null) };
}
