import type { GroceryItem } from '@/features/nutrition/types/cookbook';
import type { CorrectionMemory, Meal, MealSlot, PlannedMeal, Recipe, SavedCategory, SavedMeal, Tier } from '@/features/nutrition/types/nutrition';
import { CATALOG_KEYS, LEGACY_PRIMARY } from '@/features/nutrition/utils/metric-catalog';
import { DEFAULT_NET_CARB_RULE } from '@/features/nutrition/utils/net-carbs';

export interface PersistedNutrition {
  meals?: Meal[];
  recipes?: Recipe[];
  plans?: PlannedMeal[];
  grocery?: GroceryItem[];
  slots?: MealSlot[];
  saved?: SavedMeal[];
  categories?: SavedCategory[];
  tiers?: Record<string, Record<string, Tier>>;
  customMicros?: { key: string; profileID: string }[];
  targets?: Record<string, unknown>;
  pasteAliases?: Record<string, Record<string, string>>;
  corrections?: CorrectionMemory[];
  thirdSlotHidden?: Record<string, boolean>;
  [k: string]: unknown;
}

/** The Drinks category id for a profile. Fixed, so running the upgrade twice makes one category. */
export const drinksCategoryID = (profileID: string) => `cat-drinks-${profileID}`;

/** Sorts each profile's slots by order (ties keep their stored sequence) and renumbers them 1..n. */
export function normalizeOrder(slots: MealSlot[]): MealSlot[] {
  const byProfile = new Map<string, { slot: MealSlot; index: number }[]>();
  slots.forEach((slot, index) => {
    const list = byProfile.get(slot.profileID) ?? [];
    list.push({ slot, index });
    byProfile.set(slot.profileID, list);
  });
  const order = new Map<string, number>();
  for (const list of byProfile.values()) {
    const sorted = [...list].sort((a, b) => (Number(a.slot.order) || 0) - (Number(b.slot.order) || 0) || a.index - b.index);
    sorted.forEach((x, i) => order.set(x.slot.id, i + 1));
  }
  return slots.map((s) => (s.order === order.get(s.id) ? s : { ...s, order: order.get(s.id) ?? s.order }));
}

/** Every profile id the nutrition data mentions, plus any passed in (the profile list on disk). */
export function profileIDsOf(state: PersistedNutrition, extra: string[] = []): string[] {
  const ids = new Set<string>(extra);
  const rows = [...(state.slots ?? []), ...(state.saved ?? []), ...(state.meals ?? []), ...(state.plans ?? []), ...(state.recipes ?? []), ...(state.customMicros ?? [])];
  for (const r of rows) if (r?.profileID) ids.add(r.profileID);
  for (const k of Object.keys(state.targets ?? {})) ids.add(k);
  for (const k of Object.keys(state.tiers ?? {})) ids.add(k);
  return [...ids];
}

/**
 * Writes every metric's tier out explicitly under the defaults it had before Phase 2, so changing
 * the defaults moves nothing for an existing profile. Tiers already picked are kept as they are.
 */
export function snapshotTiers(state: PersistedNutrition, profileIDs: string[]): Record<string, Record<string, Tier>> {
  const out: Record<string, Record<string, Tier>> = { ...(state.tiers ?? {}) };
  for (const pid of profileIDs) {
    const custom = (state.customMicros ?? []).filter((m) => m.profileID === pid).map((m) => `micro:${m.key}`);
    const filled: Record<string, Tier> = {};
    for (const key of [...CATALOG_KEYS, ...custom]) filled[key] = LEGACY_PRIMARY.has(key) ? 'primary' : 'secondary';
    out[pid] = { ...filled, ...(out[pid] ?? {}) };
  }
  return out;
}

/**
 * Library fields on presets: timestamps where missing, drink presets in a Drinks category, food
 * presets with none (Uncategorized). Every other field, and the paste aliases, are left untouched.
 */
export function libraryFields(state: PersistedNutrition, profileIDs: string[], at: string): { saved: SavedMeal[]; categories: SavedCategory[] } {
  const categories = [...(state.categories ?? [])];
  for (const pid of profileIDs) {
    if (categories.some((c) => c.id === drinksCategoryID(pid))) continue;
    const mine = categories.filter((c) => c.profileID === pid);
    const order = mine.reduce((n, c) => Math.max(n, c.order), 0) + 1;
    categories.push({ id: drinksCategoryID(pid), profileID: pid, name: 'Drinks', order });
  }
  const saved = (state.saved ?? []).map((s) => {
    const createdAt = s.createdAt ?? s.updatedAt ?? at;
    const updatedAt = s.updatedAt ?? createdAt;
    const categoryIDs = s.categoryIDs ?? (s.drink ? [drinksCategoryID(s.profileID)] : []);
    return { ...s, createdAt, updatedAt, categoryIDs };
  });
  return { saved, categories };
}

/** Upgrades the persisted nutrition store. Runs on launch and on every restored backup; never changes a logged value. */
export function migrateNutrition(persisted: unknown, from: number, extraProfileIDs: string[] = [], at = new Date().toISOString()): PersistedNutrition {
  let state = { ...((persisted ?? {}) as PersistedNutrition) };
  if (from < 1) {
    const meals = (state.meals ?? []).map((m) => ({
      ...m,
      createdAt: m.createdAt ?? m.eatenAt,
      updatedAt: m.updatedAt ?? m.eatenAt,
      source: m.source ?? 'manual',
    }));
    state = { ...state, meals, netCarbRule: state.netCarbRule ?? DEFAULT_NET_CARB_RULE, tiers: state.tiers ?? {} };
  }
  // Version 2 adds the cookbook and planner; a backup from before them restores with both empty.
  state = { ...state, recipes: state.recipes ?? [], plans: state.plans ?? [] };
  // The grocery list arrived with the full cookbook; older data and backups start with an empty list.
  state = { ...state, grocery: state.grocery ?? [] };
  // Correction memory arrived in version 4; older data and backups start with none remembered.
  state = { ...state, corrections: state.corrections ?? [] };
  if (from < 3) {
    const pids = profileIDsOf(state, extraProfileIDs);
    const lib = libraryFields(state, pids, at);
    state = {
      ...state,
      tiers: snapshotTiers(state, pids),
      slots: normalizeOrder(state.slots ?? []),
      saved: lib.saved,
      categories: lib.categories,
      thirdSlotHidden: state.thirdSlotHidden ?? {},
    };
  }
  return state;
}
