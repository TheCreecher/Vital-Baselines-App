import { useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import { useDosesStore } from '@/features/doses/store/doses-store';
import { removeArchivedWhere } from '@/lib/archive';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { useLogStore } from '@/features/log/store/log-store';
import { useMindStore } from '@/features/mind/store/mind-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useProfileStore } from '@/features/profile/store/profile-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { useAnnotationsStore } from '@/features/trends/store/annotations-store';
import { useWearablesStore } from '@/features/wearables/store/wearables-store';

function omit<T>(rec: Record<string, T>, drop: (key: string) => boolean): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!drop(k)) out[k] = v;
  }
  return out;
}

/** Whether a phrase typed by the person matches the configured one: trimmed, any letter case. */
export function phraseMatches(typed: string, phrase: string): boolean {
  return typed.trim().toLowerCase() === phrase.trim().toLowerCase() && phrase.trim() !== '';
}

/**
 * Permanently remove a profile and every row saved under it, in every store on this device:
 * log entries, drafts, custom fields, nutrition, labs, medications, conditions, visit topics,
 * journal, dose marks, wearable days, metric selection, chart notes, pinned markers,
 * retake dates, clinicians and reminders.
 * Refuses to remove the last remaining profile.
 */
export function wipeProfile(id: string): boolean {
  const profiles = useProfileStore.getState().profiles;
  if (profiles.length < 2 || !profiles.some((p) => p.id === id)) return false;
  const mine = (row: { profileID: string }) => row.profileID !== id;
  const byKey = (k: string) => k === id || k.startsWith(`${id}:`);

  // Archived months first, so a crash part-way never leaves old rows for a profile that is gone.
  removeArchivedWhere<{ profileID: string }>('entries', (r) => r.profileID === id);
  removeArchivedWhere<{ profileID: string }>('meals', (r) => r.profileID === id);

  const log = useLogStore.getState();
  const removedFields = new Set(log.customFields.filter((f) => f.profileID === id).map((f) => f.id));
  useLogStore.setState({
    entries: log.entries.filter(mine),
    drafts: omit(log.drafts, byKey),
    customFields: log.customFields.filter((f) => !removedFields.has(f.id)),
    celebratedStreak: omit(log.celebratedStreak, byKey),
    measureCadence: omit(log.measureCadence, byKey),
    nodeCadence: omit(log.nodeCadence, byKey),
    dailyForm: omit(log.dailyForm, byKey),
  });

  const n = useNutritionStore.getState();
  useNutritionStore.setState({
    meals: n.meals.filter(mine),
    recipes: (n.recipes ?? []).filter(mine),
    plans: (n.plans ?? []).filter(mine),
    slots: n.slots.filter(mine),
    saved: n.saved.filter(mine),
    targets: omit(n.targets, byKey),
    customMicros: n.customMicros.filter(mine),
    tiers: omit(n.tiers ?? {}, byKey),
    pasteAliases: omit(n.pasteAliases ?? {}, byKey),
    corrections: (n.corrections ?? []).filter(mine),
  });

  const labs = useLabsStore.getState();
  const removedTopics = new Set(labs.topics.filter((t) => t.profileID === id).map((t) => t.id));
  useLabsStore.setState({
    results: labs.results.filter(mine),
    ranges: omit(labs.ranges, byKey),
    customMarkers: labs.customMarkers.filter(mine),
    meds: labs.meds.filter(mine),
    conditions: labs.conditions.filter(mine),
    topics: labs.topics.filter(mine),
    checkedTopics: omit(labs.checkedTopics, (k) => removedTopics.has(k)),
    prepNotes: omit(labs.prepNotes, byKey),
    pins: omit(labs.pins, byKey),
    retakes: omit(labs.retakes, byKey),
  });

  useCliniciansStore.getState().purgeProfile(id);
  useRemindersStore.getState().purgeProfile(id);

  const mind = useMindStore.getState();
  useMindStore.setState({
    entries: mind.entries.filter(mine),
    customTags: mind.customTags.filter(mine),
    activeTags: omit(mind.activeTags, byKey),
  });

  useDosesStore.getState().clearProfile(id);

  const w = useWearablesStore.getState();
  useWearablesStore.setState({ days: w.days.filter(mine), imports: omit(w.imports, byKey) });

  useSelectionStore.setState({ byProfile: omit(useSelectionStore.getState().byProfile, byKey) });
  useAnnotationsStore.setState({ notes: useAnnotationsStore.getState().notes.filter(mine) });

  useProfileStore.getState().deleteProfile(id);
  return true;
}
