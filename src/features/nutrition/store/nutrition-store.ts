import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CorrectionMemory, Meal, NetCarbRule, Nutrients, NutritionState, SavedMeal, Targets } from '@/features/nutrition/types/nutrition';
import { normalizeSnippet, validateCorrection } from '@/features/nutrition/utils/correction-memory';
import { POLYOL_KEYS } from '@/features/nutrition/utils/metric-catalog';
import { drinksCategoryID, migrateNutrition, normalizeOrder } from '@/features/nutrition/utils/nutrition-migrate';
import { computeNetCarbs, DEFAULT_NET_CARB_RULE, fiberOf, sugarAlcoholTotal } from '@/features/nutrition/utils/net-carbs';
import { consolidate } from '@/features/nutrition/utils/cook/grocery';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
import { TOUR_VERSION } from '@/features/nutrition/utils/tour-steps';
import { archivedRows, editArchived, removeArchivedWhere } from '@/lib/archive';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export { MICROS } from '@/features/nutrition/utils/metric-catalog';

export const DEFAULT_TARGETS: Targets = {
  calories: 2200,
  protein: 170,
  netCarbs: 220,
  fat: 75,
  fiber: 30,
  micros: {
    vitamin_d: 20,
    calcium: 1000,
    iron: 18,
    potassium: 4700,
    sodium: 2300,
    magnesium: 420,
    zinc: 11,
    b12: 2.4,
    vitamin_c: 90,
    omega3: 1.6,
    sat_fat: 22,
    mono_fat: 30,
    poly_fat: 20,
    trans_fat: 0,
    cholesterol: 300,
    added_sugar: 25,
    sugar_alcohol: 20,
  },
};

/** Net carbs under the shared rule set in Nutrition (Dashboard, Charts and Reports all read this). */
export const netCarbs = (n: Nutrients, rule: NetCarbRule = useNutritionStore.getState().netCarbRule ?? DEFAULT_NET_CARB_RULE) =>
  computeNetCarbs(n, rule);

export const useNutritionStore = create<NutritionState>()(
  persist(
    (set, get) => ({
      meals: [],
      recipes: [],
      addRecipe: (recipe) => {
        const id = uid('rc');
        const now = new Date().toISOString();
        set({ recipes: [...(get().recipes ?? []), { ...recipe, id, createdAt: now, updatedAt: now }] });
        return id;
      },
      updateRecipe: (id, patch) => {
        const now = new Date().toISOString();
        set({ recipes: (get().recipes ?? []).map((r) => (r.id === id ? { ...r, ...patch, updatedAt: now } : r)) });
      },
      // Plans keep their own copy of the nutrients, so deleting a recipe leaves them readable.
      deleteRecipe: (id) => set({ recipes: (get().recipes ?? []).filter((r) => r.id !== id) }),
      duplicateRecipe: (id) => {
        const r = (get().recipes ?? []).find((x) => x.id === id);
        if (!r) return undefined;
        const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = r;
        const names = new Set((get().recipes ?? []).filter((x) => x.profileID === r.profileID).map((x) => x.name.toLowerCase()));
        let n = 2;
        while (names.has(`${r.name} (${n})`.toLowerCase())) n++;
        return get().addRecipe({ ...rest, name: `${r.name} (${n})`, ingredients: r.ingredients.map((i) => ({ ...i, id: uid('ing') })), steps: [...(r.steps ?? [])] });
      },
      grocery: [],
      addGrocery: (profileID, items) => {
        const now = new Date().toISOString();
        const kept = (get().grocery ?? []).filter((g) => g.profileID !== profileID || g.checked);
        const open = (get().grocery ?? []).filter((g) => g.profileID === profileID && !g.checked);
        const fresh = items.map((i) => ({ ...i, id: uid('gr'), profileID, checked: i.checked ?? false, createdAt: now, updatedAt: now }));
        // New lines fold into the unchecked ones they match, so the list never holds "2 eggs" twice.
        const merged = consolidate([...open, ...fresh]).map((g) => (open.some((o) => o.id === g.id && o.quantity === g.quantity && o.unit === g.unit) ? g : { ...g, updatedAt: now }));
        set({ grocery: [...kept, ...merged] });
      },
      updateGrocery: (id, patch) => {
        const now = new Date().toISOString();
        set({ grocery: (get().grocery ?? []).map((g) => (g.id === id ? { ...g, ...patch, updatedAt: now } : g)) });
      },
      toggleGrocery: (id) => {
        const g = (get().grocery ?? []).find((x) => x.id === id);
        if (g) get().updateGrocery(id, { checked: !g.checked });
      },
      deleteGrocery: (id) => set({ grocery: (get().grocery ?? []).filter((g) => g.id !== id) }),
      clearCheckedGrocery: (profileID) => set({ grocery: (get().grocery ?? []).filter((g) => g.profileID !== profileID || !g.checked) }),
      clearGrocery: (profileID) => set({ grocery: (get().grocery ?? []).filter((g) => g.profileID !== profileID) }),
      moveCategory: (id, by) => {
        const all = get().categories ?? [];
        const cat = all.find((c) => c.id === id);
        if (!cat) return;
        const mine = all.filter((c) => c.profileID === cat.profileID).sort((a, b) => a.order - b.order);
        const i = mine.findIndex((c) => c.id === id);
        const j = i + by;
        if (j < 0 || j >= mine.length) return;
        const swapped = [...mine];
        [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
        const order = new Map(swapped.map((c, k) => [c.id, k + 1]));
        set({ categories: all.map((c) => (order.has(c.id) ? { ...c, order: order.get(c.id) ?? c.order } : c)) });
      },
      plans: [],
      addPlan: (plan) => {
        const id = uid('pl');
        const now = new Date().toISOString();
        set({ plans: [...(get().plans ?? []), { ...plan, id, status: 'planned', createdAt: now, updatedAt: now }] });
        return id;
      },
      updatePlan: (id, patch) => {
        const now = new Date().toISOString();
        set({ plans: (get().plans ?? []).map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p)) });
      },
      deletePlan: (id) => set({ plans: (get().plans ?? []).filter((p) => p.id !== id) }),
      logPlan: (id, eatenAt, slotID) => {
        const plan = (get().plans ?? []).find((p) => p.id === id);
        if (!plan) return undefined;
        const total = scaleNutrients(plan.nutrients, plan.servings);
        const mealID = get().addMeal({
          ...total,
          profileID: plan.profileID,
          slotID: slotID ?? plan.slotID,
          name: plan.name,
          eatenAt: eatenAt.toISOString(),
          notes: plan.notes,
          source: plan.sourceKind === 'recipe' ? 'recipe' : 'plan',
          serving: { label: 'serving', multiplier: plan.servings, base: plan.nutrients },
        });
        get().updatePlan(id, { status: 'logged', mealID, slotID: slotID ?? plan.slotID });
        return mealID;
      },
      netCarbRule: DEFAULT_NET_CARB_RULE,
      tiers: {},
      // A fresh meals array makes every screen that derives net carbs from meals recompute.
      setNetCarbRule: (netCarbRule) => set({ netCarbRule, meals: [...get().meals] }),
      setTier: (profileID, key, tier) =>
        set({ tiers: { ...get().tiers, [profileID]: { ...(get().tiers[profileID] ?? {}), [key]: tier } } }),
      resetTiers: (profileID) => {
        const { [profileID]: _gone, ...rest } = get().tiers;
        set({ tiers: rest });
      },
      // The core metrics are the catalog defaults, so clearing the profile's picks restores them.
      resetTiersToCore: (profileID) => get().resetTiers(profileID),
      renameSaved: (id, name) => get().updateSaved(id, { name }),
      updateSaved: (id, patch) => {
        const now = new Date().toISOString();
        set({ saved: get().saved.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: now } : s)) });
      },
      categories: [],
      addCategory: (profileID, name) => {
        const mine = (get().categories ?? []).filter((c) => c.profileID === profileID);
        const id = uid('cat');
        const order = mine.reduce((n, c) => Math.max(n, c.order), 0) + 1;
        set({ categories: [...(get().categories ?? []), { id, profileID, name: name.trim(), order }] });
        return id;
      },
      renameCategory: (id, name) => set({ categories: (get().categories ?? []).map((c) => (c.id === id ? { ...c, name: name.trim() } : c)) }),
      deleteCategory: (id) => {
        const now = new Date().toISOString();
        set({
          categories: (get().categories ?? []).filter((c) => c.id !== id),
          saved: get().saved.map((s) => (s.categoryIDs?.includes(id) ? { ...s, categoryIDs: s.categoryIDs.filter((c) => c !== id), updatedAt: now } : s)),
        });
      },
      setSavedCategories: (savedID, categoryIDs) => get().updateSaved(savedID, { categoryIDs: Array.from(new Set(categoryIDs)) }),
      thirdSlotHidden: {},
      setThirdSlotHidden: (profileID, hidden) => set({ thirdSlotHidden: { ...(get().thirdSlotHidden ?? {}), [profileID]: hidden } }),
      slots: [],
      saved: [],
      targets: {},
      addMeal: (meal) => {
        const id = uid('m');
        const now = new Date().toISOString();
        set({ meals: [...get().meals, { source: 'manual', ...meal, id, createdAt: now, updatedAt: now }] });
        return id;
      },
      updateMeal: (id, patch) => {
        const { createdAt: _keep, ...rest } = patch;
        const now = new Date().toISOString();
        if (get().meals.some((m) => m.id === id)) {
          set({ meals: get().meals.map((m) => (m.id === id ? { ...m, ...rest, updatedAt: now } : m)) });
          return;
        }
        const { toHot } = editArchived<Meal>('meals', (m) => m.id === id, (m) => ({ ...m, ...rest, updatedAt: now }));
        if (toHot.length > 0) set({ meals: [...get().meals, ...toHot] });
      },
      deleteMeal: (id) => {
        if (!get().meals.some((m) => m.id === id)) removeArchivedWhere<Meal>('meals', (m) => m.id === id);
        set({ meals: get().meals.filter((m) => m.id !== id) });
      },
      addSlot: (profileID, label) => {
        const mine = get().slots.filter((s) => s.profileID === profileID);
        const order = mine.reduce((n, s) => Math.max(n, s.order), 0) + 1;
        const names = new Set(mine.map((s) => s.name));
        let n = mine.length + 1;
        while (names.has(`Meal ${n}`)) n++;
        // A third slot added from the prompt sits between the morning and evening meals.
        const minutes = mine.length === 2 ? 13 * 60 : 12 * 60;
        set({ slots: [...get().slots, { id: uid('s'), profileID, name: `Meal ${n}`, label, defaultMinutes: minutes, order }] });
      },
      renameSlot: (id, label) => set({ slots: get().slots.map((s) => (s.id === id ? { ...s, label } : s)) }),
      reorderSlots: (profileID, orderedSlotIDs) => {
        const mine = get().slots.filter((s) => s.profileID === profileID).sort((a, b) => a.order - b.order);
        const listed = orderedSlotIDs.filter((id) => mine.some((s) => s.id === id));
        const rest = mine.filter((s) => !listed.includes(s.id)).map((s) => s.id);
        const order = new Map([...listed, ...rest].map((id, i) => [id, i + 1]));
        set({ slots: normalizeOrder(get().slots.map((s) => (order.has(s.id) ? { ...s, order: order.get(s.id) ?? s.order } : s))) });
      },
      deleteSlot: (id, moveToSlotID) => {
        const slot = get().slots.find((s) => s.id === id);
        if (!slot) return false;
        const mine = get().slots.filter((s) => s.profileID === slot.profileID);
        if (mine.length <= 1) return false;
        if (moveToSlotID === id || !mine.some((s) => s.id === moveToSlotID)) return false;
        const now = new Date().toISOString();
        const move = <T extends { slotID: string }>(r: T): T => ({ ...r, slotID: moveToSlotID, updatedAt: now });
        const { toHot } = editArchived<Meal>('meals', (m) => m.slotID === id, move);
        set({
          meals: [...get().meals.map((m) => (m.slotID === id ? move(m) : m)), ...toHot],
          plans: (get().plans ?? []).map((p) => (p.slotID === id ? move(p) : p)),
          slots: normalizeOrder(get().slots.filter((s) => s.id !== id)),
        });
        return true;
      },
      saveMealAsSaved: (mealID, mode = 'keep') => {
        const m = get().meals.find((x) => x.id === mealID) ?? archivedRows<Meal>('meals', null).find((x) => x.id === mealID);
        if (!m) return;
        const { id: _id, slotID: _slot, eatenAt: _at, notes: _notes, createdAt: _c, updatedAt: _u, source: _s, flags: _f, serving: _sv, drink, ...rest } = m;
        // The preset keeps the whole entry's nutrients, so a drink keeps the whole entry's volume with them.
        get().addSaved({ ...rest, ...(drink ? { drink: { ...drink } } : {}) }, mode);
      },
      addSaved: (saved, mode = 'keep') => {
        const now = new Date().toISOString();
        const same = findSavedByName(get().saved, saved.profileID, saved.name);
        if (same && mode === 'replace') {
          const next: SavedMeal = { ...saved, categoryIDs: saved.categoryIDs ?? same.categoryIDs, id: same.id, createdAt: same.createdAt ?? now, updatedAt: now };
          set({ saved: get().saved.map((s) => (s.id === same.id ? next : s)) });
          return same.id;
        }
        const name = same ? freeName(get().saved, saved.profileID, saved.name) : saved.name;
        const categoryIDs = saved.categoryIDs ?? (saved.drink ? [ensureDrinksCategory(saved.profileID)] : []);
        const id = uid('sv');
        set({ saved: [...get().saved, { ...saved, name, categoryIDs, id, createdAt: now, updatedAt: now }] });
        return id;
      },
      deleteSaved: (id) => set({ saved: get().saved.filter((s) => s.id !== id) }),
      pasteAliases: {},
      setPasteAlias: (profileID, alias, key) => {
        const all = get().pasteAliases ?? {};
        set({ pasteAliases: { ...all, [profileID]: { ...(all[profileID] ?? {}), [alias.toLowerCase().trim()]: key } } });
      },
      removePasteAlias: (profileID, alias) => {
        const all = get().pasteAliases ?? {};
        const { [alias.toLowerCase().trim()]: _gone, ...rest } = all[profileID] ?? {};
        set({ pasteAliases: { ...all, [profileID]: rest } });
      },
      corrections: [],
      rememberCorrection: (input) => {
        const check = validateCorrection(input);
        if (!check.ok) return { ok: false, reason: check.reason };
        const now = new Date().toISOString();
        const list = get().corrections ?? [];
        const snippet = normalizeSnippet(input.rawSnippet);
        const same = list.find(
          (c) => c.profileID === input.profileID && c.sourceType === input.sourceType && c.canonicalKey === input.canonicalKey && normalizeSnippet(c.rawSnippet) === snippet,
        );
        if (same && same.editedValue === input.editedValue && same.editedUnit === input.editedUnit) {
          set({ corrections: list.map((c) => (c.id === same.id ? { ...c, uses: c.uses + 1, updatedAt: now, quarantined: undefined, quarantineReason: undefined } : c)) });
          return { ok: true };
        }
        if (same) {
          // Two different corrections for the same line: keep both, apply neither until the person decides.
          const next: CorrectionMemory = { ...input, id: uid('cr'), createdAt: now, updatedAt: now, uses: 1, quarantined: true, quarantineReason: 'ambiguous' };
          set({
            corrections: [
              ...list.map((c) => (c.id === same.id ? { ...c, quarantined: true, quarantineReason: 'ambiguous' as const, updatedAt: now } : c)),
              next,
            ],
          });
          return { ok: true, quarantined: true };
        }
        const next: CorrectionMemory = { ...input, id: uid('cr'), createdAt: now, updatedAt: now, uses: 1 };
        set({ corrections: [...list, next] });
        return { ok: true };
      },
      removeCorrection: (id) => set({ corrections: (get().corrections ?? []).filter((c) => c.id !== id) }),
      clearCorrections: (profileID) => set({ corrections: (get().corrections ?? []).filter((c) => c.profileID !== profileID) }),
      setTargets: (profileID, targets) => set({ targets: { ...get().targets, [profileID]: targets } }),
      customMicros: [],
      addCustomMicro: (profileID, label, unit) => {
        const key = `cmic_${uid('n')}`;
        set({ customMicros: [...get().customMicros, { key, label, unit, profileID }] });
        return key;
      },
      removeCustomMicro: (key) => set({ customMicros: get().customMicros.filter((m) => m.key !== key) }),
      drinksHelpHidden: false,
      setDrinksHelpHidden: (drinksHelpHidden) => set({ drinksHelpHidden }),
      nutritionTourDone: false,
      setNutritionTourDone: (nutritionTourDone) => set({ nutritionTourDone, nutritionTourVersion: nutritionTourDone ? TOUR_VERSION : get().nutritionTourVersion }),
    }),
    {
      name: 'vl-nutrition',
      storage: createJSONStorage(() => sqliteStorage),
      version: 4,
      // Runs on launch and on every restored backup. Adds the new fields; never changes a logged value.
      migrate: (persisted, from) => migrateNutrition(persisted, from, profileIDsOnDisk()) as unknown as NutritionState,
    },
  ),
);

export { migrateNutrition };

/** Profiles saved on this device, read straight from storage because the profile store may not be loaded yet. */
function profileIDsOnDisk(): string[] {
  try {
    const raw = sqliteStorage.getItem('vl-profiles');
    if (typeof raw !== 'string') return [];
    const parsed = JSON.parse(raw) as { state?: { profiles?: { id: string }[] } };
    return (parsed.state?.profiles ?? []).map((p) => p.id);
  } catch {
    return [];
  }
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A preset in the profile's library with this name, ignoring case and spacing at the ends. */
export function findSavedByName(saved: SavedMeal[], profileID: string, name: string): SavedMeal | undefined {
  return saved.find((s) => s.profileID === profileID && sameName(s.name, name));
}

/** "Name (2)", "Name (3)": the first name not yet in the library. */
export function freeName(saved: SavedMeal[], profileID: string, name: string): string {
  const base = name.trim();
  for (let n = 2; ; n++) {
    const next = `${base} (${n})`;
    if (!findSavedByName(saved, profileID, next)) return next;
  }
}

/** The profile's Drinks category, created the first time a drink is saved. */
function ensureDrinksCategory(profileID: string): string {
  const st = useNutritionStore.getState();
  const id = drinksCategoryID(profileID);
  if ((st.categories ?? []).some((c) => c.id === id)) return id;
  const order = (st.categories ?? []).filter((c) => c.profileID === profileID).reduce((n, c) => Math.max(n, c.order), 0) + 1;
  useNutritionStore.setState({ categories: [...(st.categories ?? []), { id, profileID, name: 'Drinks', order }] });
  return id;
}

/** Micros with the calculated ones filled: sugar alcohols at least their subtypes, natural sugars = total − added. */
export function effectiveMicros(micros: Record<string, number>): Record<string, number> {
  const out = { ...micros };
  const hasPolyol = POLYOL_KEYS.some((k) => out[k] !== undefined);
  if (hasPolyol || out.sugar_alcohol !== undefined) out.sugar_alcohol = sugarAlcoholTotal(out);
  if (out.total_sugar !== undefined && out.natural_sugar === undefined) out.natural_sugar = Math.max(0, out.total_sugar - (out.added_sugar ?? 0));
  const k12 = (out.vitamin_k1 ?? 0) + (out.vitamin_k2 ?? 0);
  if (k12 > 0) out.vitamin_k = Math.max(out.vitamin_k ?? 0, k12);
  return out;
}

export function sumNutrients(meals: Meal[]): Nutrients {
  const total: Nutrients = { calories: 0, protein: 0, carbs: 0, fiberSoluble: 0, fiberInsoluble: 0, fiberTotal: 0, fat: 0, micros: {} };
  for (const m of meals) {
    total.calories += m.calories;
    total.protein += m.protein;
    total.carbs += m.carbs;
    total.fiberSoluble += m.fiberSoluble;
    total.fiberInsoluble += m.fiberInsoluble;
    total.fiberTotal = (total.fiberTotal ?? 0) + fiberOf(m);
    total.fat += m.fat;
    for (const [k, v] of Object.entries(effectiveMicros(m.micros ?? {}))) total.micros[k] = (total.micros[k] ?? 0) + v;
  }
  return total;
}

export function latestMealAt(meals: Meal[], profileID: string, before = Date.now()): string | undefined {
  let best: string | undefined;
  for (const m of meals) {
    if (m.profileID !== profileID) continue;
    if (new Date(m.eatenAt).getTime() > before) continue;
    // Water, black coffee and other zero-calorie drinks leave the fasting window alone.
    if (m.drink && m.calories < 1) continue;
    if (!best || m.eatenAt > best) best = m.eatenAt;
  }
  return best;
}

