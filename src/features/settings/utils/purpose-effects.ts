import { sectionByID } from '@/features/log/utils/catalog';
import { useLogStore } from '@/features/log/store/log-store';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { purposesForKeys } from '@/features/selection/utils/pick-catalog';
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

/** Newly ticking any metric turns on the purposes its section needs, so a metric ticked in Tracked metrics shows even when setup was skipped with the Health & Labs default. */
export function turnOnPickedPurposes(profileID: string, before: string[]) {
  const keys = useSelectionStore.getState().byProfile[profileID] ?? [];
  const added = keys.filter((k) => !before.includes(k));
  if (added.length === 0) return;
  const { customFields } = useLogStore.getState();
  const { purposes } = useSettingsStore.getState();
  const need = purposesForKeys(profileID, added, customFields).filter((p) => !purposes.includes(p));
  if (need.length === 0) return;
  const { setPurposes } = useSettingsStore.getState();
  setPurposes([...purposes, ...need]);
}
