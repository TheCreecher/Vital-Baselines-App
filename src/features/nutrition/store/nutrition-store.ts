import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Meal, NetCarbRule, Nutrients, NutritionState, PlannedMeal, Recipe, Targets } from '@/features/nutrition/types/nutrition';
import { POLYOL_KEYS } from '@/features/nutrition/utils/metric-catalog';
import { computeNetCarbs, DEFAULT_NET_CARB_RULE, fiberOf, sugarAlcoholTotal } from '@/features/nutrition/utils/net-carbs';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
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
      renameSaved: (id, name) => set({ saved: get().saved.map((s) => (s.id === id ? { ...s, name, updatedAt: new Date().toISOString() } : s)) }),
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
        const order = mine.length + 1;
        set({
          slots: [
            ...get().slots,
            { id: uid('s'), profileID, name: `Meal ${order}`, label, defaultMinutes: 12 * 60, order },
          ],
        });
      },
      renameSlot: (id, label) => set({ slots: get().slots.map((s) => (s.id === id ? { ...s, label } : s)) }),
      deleteSlot: (id) => {
        removeArchivedWhere<Meal>('meals', (m) => m.slotID === id);
        set({ slots: get().slots.filter((s) => s.id !== id), meals: get().meals.filter((m) => m.slotID !== id) });
      },
      saveMealAsSaved: (mealID) => {
        const m = get().meals.find((x) => x.id === mealID) ?? archivedRows<Meal>('meals', null).find((x) => x.id === mealID);
        if (!m) return;
        if (get().saved.some((s) => s.profileID === m.profileID && s.name === m.name)) return;
        const { id: _id, slotID: _slot, eatenAt: _at, notes: _notes, createdAt: _c, updatedAt: _u, source: _s, flags: _f, serving: _sv, drink, ...rest } = m;
        // The preset keeps the whole entry's nutrients, so a drink keeps the whole entry's volume with them.
        const now = new Date().toISOString();
        set({ saved: [...get().saved, { ...rest, ...(drink ? { drink: { ...drink } } : {}), id: uid('sv'), createdAt: now, updatedAt: now }] });
      },
      addSaved: (saved) => {
        const same = get().saved.find((s) => s.profileID === saved.profileID && s.name === saved.name);
        const id = same?.id ?? uid('sv');
        const now = new Date().toISOString();
        set({ saved: [...get().saved.filter((s) => s.id !== id), { ...saved, id, createdAt: same?.createdAt ?? now, updatedAt: now }] });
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
      setNutritionTourDone: (nutritionTourDone) => set({ nutritionTourDone }),
    }),
    {
      name: 'vl-nutrition',
      storage: createJSONStorage(() => sqliteStorage),
      version: 2,
      // Runs on launch and on every restored backup. Adds the new fields; never changes a logged value.
      migrate: (persisted, from) => migrateNutrition(persisted, from) as unknown as NutritionState,
    },
  ),
);

interface PersistedNutrition {
  meals?: Meal[];
  recipes?: Recipe[];
  plans?: PlannedMeal[];
  [k: string]: unknown;
}

export function migrateNutrition(persisted: unknown, from: number): PersistedNutrition {
  const state = (persisted ?? {}) as PersistedNutrition;
  // Version 2 adds the cookbook and planner; a backup from before them restores with both empty.
  const withPhase3 = (st: PersistedNutrition): PersistedNutrition => ({ ...st, recipes: st.recipes ?? [], plans: st.plans ?? [] });
  if (from >= 1) return withPhase3(state);
  const meals = (state.meals ?? []).map((m) => ({
    ...m,
    createdAt: m.createdAt ?? m.eatenAt,
    updatedAt: m.updatedAt ?? m.eatenAt,
    source: m.source ?? 'manual',
  }));
  return withPhase3({ ...state, meals, netCarbRule: state.netCarbRule ?? DEFAULT_NET_CARB_RULE, tiers: state.tiers ?? {} });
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

