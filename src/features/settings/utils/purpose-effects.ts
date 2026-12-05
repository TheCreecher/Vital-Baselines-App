import { sectionByID } from '@/features/log/utils/catalog';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import type { Purpose } from '@/features/settings/types/settings-state';

/**
 * Turning the mental purpose on gives every profile that has a metric selection but no mind
 * metrics yet the core ratings. Profiles with their own mind picks are left as they are.
 * Turning a purpose off only hides its sections; picks are kept.
 */
export function applyPurposeOn(p: Purpose) {
  if (p !== 'mental') return;
  const fields = sectionByID('mind')?.fields ?? [];
  const all = fields.map((f) => f.key);
  const core = fields.filter((f) => f.tier === 'core').map((f) => f.key);
  const store = useSelectionStore.getState();
  for (const [profileID, keys] of Object.entries(store.byProfile)) {
    if (keys.some((k) => all.includes(k))) continue;
    store.setMany(profileID, core, true);
  }
}

/** Newly ticking a mind metric (ratings, journal or tags) turns the optional mental purpose on. */
export function turnOnPickedPurposes(profileID: string, before: string[]) {
  const keys = useSelectionStore.getState().byProfile[profileID] ?? [];
  const mind = (sectionByID('mind')?.fields ?? []).map((f) => f.key);
  if (!keys.some((k) => !before.includes(k) && (mind.includes(k) || k.startsWith('mind:')))) return;
  const { purposes, setPurposes } = useSettingsStore.getState();
  if (purposes.includes('mental')) return;
  setPurposes([...purposes, 'mental']);
}
