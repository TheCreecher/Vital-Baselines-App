import { useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import { useDosesStore } from '@/features/doses/store/doses-store';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { useLogStore } from '@/features/log/store/log-store';
import { useMindStore } from '@/features/mind/store/mind-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { usePrefsStore } from '@/features/prefs/store/prefs-store';
import { useProfileStore } from '@/features/profile/store/profile-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import { useAnnotationsStore } from '@/features/trends/store/annotations-store';
import { useWearablesStore } from '@/features/wearables/store/wearables-store';
import { archiveBump } from '@/lib/archive';

/** Reloads every store from disk after something rewrote the rows underneath them (an upgrade, the archive move, a restore). */
export async function rehydrateAll(): Promise<void> {
  await Promise.all([
    useProfileStore.persist.rehydrate(),
    useLogStore.persist.rehydrate(),
    useNutritionStore.persist.rehydrate(),
    useLabsStore.persist.rehydrate(),
    usePrefsStore.persist.rehydrate(),
    useWearablesStore.persist.rehydrate(),
    useSettingsStore.persist.rehydrate(),
    useSelectionStore.persist.rehydrate(),
    useAnnotationsStore.persist.rehydrate(),
    useMindStore.persist.rehydrate(),
    useDosesStore.persist.rehydrate(),
    useCliniciansStore.persist.rehydrate(),
    useRemindersStore.persist.rehydrate(),
  ]);
  archiveBump();
}
