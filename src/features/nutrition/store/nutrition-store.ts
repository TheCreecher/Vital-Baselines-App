import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Meal, MicroDef, Nutrients, NutritionState, Targets } from '@/features/nutrition/types/nutrition';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export const MICROS: MicroDef[] = [
  { key: 'vitamin_d', label: 'Vitamin D', unit: 'µg', hint: '1 µg = 40 IU' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
  { key: 'iron', label: 'Iron', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', unit: 'mg' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg' },
  { key: 'zinc', label: 'Zinc', unit: 'mg' },
  { key: 'b12', label: 'Vitamin B12', unit: 'µg' },
  { key: 'vitamin_c', label: 'Vitamin C', unit: 'mg' },
  { key: 'omega3', label: 'Omega-3 (EPA + DHA)', unit: 'g', hint: '1 g = 1,000 mg' },
  { key: 'sat_fat', label: 'Saturated fat', unit: 'g' },
  { key: 'mono_fat', label: 'Monounsaturated fat', unit: 'g' },
  { key: 'poly_fat', label: 'Polyunsaturated fat', unit: 'g' },
  { key: 'trans_fat', label: 'Trans fat', unit: 'g' },
  { key: 'cholesterol', label: 'Cholesterol', unit: 'mg' },
  { key: 'added_sugar', label: 'Added sugars', unit: 'g' },
  { key: 'sugar_alcohol', label: 'Sugar alcohols', unit: 'g' },
];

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

export const netCarbs = (n: Nutrients) => Math.max(0, n.carbs - n.fiberSoluble - n.fiberInsoluble);

export const useNutritionStore = create<NutritionState>()(
  persist(
    (set, get) => ({
      meals: [],
      slots: [],
      saved: [],
      targets: {},
      addMeal: (meal) => {
        const id = uid('m');
        set({ meals: [...get().meals, { ...meal, id }] });
        return id;
      },
      updateMeal: (id, patch) => set({ meals: get().meals.map((m) => (m.id === id ? { ...m, ...patch } : m)) }),
      deleteMeal: (id) => set({ meals: get().meals.filter((m) => m.id !== id) }),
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
      deleteSlot: (id) =>
        set({ slots: get().slots.filter((s) => s.id !== id), meals: get().meals.filter((m) => m.slotID !== id) }),
      saveMealAsSaved: (mealID) => {
        const m = get().meals.find((x) => x.id === mealID);
        if (!m) return;
        if (get().saved.some((s) => s.profileID === m.profileID && s.name === m.name)) return;
        const { id: _id, slotID: _slot, eatenAt: _at, notes: _notes, ...rest } = m;
        set({ saved: [...get().saved, { ...rest, id: uid('sv') }] });
      },
      deleteSaved: (id) => set({ saved: get().saved.filter((s) => s.id !== id) }),
      setTargets: (profileID, targets) => set({ targets: { ...get().targets, [profileID]: targets } }),
      customMicros: [],
      addCustomMicro: (profileID, label, unit) => {
        const key = `cmic_${uid('n')}`;
        set({ customMicros: [...get().customMicros, { key, label, unit, profileID }] });
        useSelectionStore.getState().enable(profileID, [`micro:${key}`]);
        return key;
      },
      removeCustomMicro: (key) => set({ customMicros: get().customMicros.filter((m) => m.key !== key) }),
    }),
    { name: 'vl-nutrition', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export function sumNutrients(meals: Meal[]): Nutrients {
  const total: Nutrients = { calories: 0, protein: 0, carbs: 0, fiberSoluble: 0, fiberInsoluble: 0, fat: 0, micros: {} };
  for (const m of meals) {
    total.calories += m.calories;
    total.protein += m.protein;
    total.carbs += m.carbs;
    total.fiberSoluble += m.fiberSoluble;
    total.fiberInsoluble += m.fiberInsoluble;
    total.fat += m.fat;
    for (const [k, v] of Object.entries(m.micros)) total.micros[k] = (total.micros[k] ?? 0) + v;
  }
  return total;
}

export function latestMealAt(meals: Meal[], profileID: string, before = Date.now()): string | undefined {
  let best: string | undefined;
  for (const m of meals) {
    if (m.profileID !== profileID) continue;
    if (new Date(m.eatenAt).getTime() > before) continue;
    if (!best || m.eatenAt > best) best = m.eatenAt;
  }
  return best;
}

