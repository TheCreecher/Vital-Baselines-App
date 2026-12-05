import type { LifestylePreset, MetabolicInputs, NutritionPlan, Targets } from '@/features/nutrition/types/nutrition';

export const KCAL = { protein: 4, carbs: 4, fat: 9 } as const;

export const ACTIVITY: { value: number; label: string }[] = [
  { value: 1.2, label: 'Sedentary · 1.2' },
  { value: 1.375, label: 'Light · 1.375' },
  { value: 1.55, label: 'Moderate · 1.55' },
  { value: 1.725, label: 'Very active · 1.725' },
  { value: 1.9, label: 'Extra active · 1.9' },
];

export const GOAL_OFFSET = { cut: -500, maintain: 0, gain: 300 } as const;

export const DEFAULT_METABOLIC: MetabolicInputs = { profile: 'custom', activity: 1.2, formula: 'mifflin', goal: 'maintain', offset: 0 };

export const PRESETS: LifestylePreset[] = [
  {
    id: 'creator_ketovore',
    name: 'Vital Baseline Creator Ketovore',
    mode: 'carbCap',
    carbCap: 50,
    proteinPct: 45,
    fatPct: 55,
    kcalRange: [1800, 2200],
    softCap: 2400,
    note: '50 g net-carb flexible cap · remaining calories 45% protein / 55% fat · 1,800–2,200 kcal default range, 2,400 kcal soft cap.',
    foodNotes: [
      'Fatty fish such as salmon',
      'Beef, steak, brisket, ribs',
      'Minimal poultry',
      'Whole produce, berries, avocado, nuts',
      'Avocado or coconut oil for cooking',
      'Skip liquid HFCS and refined seed oils',
    ],
  },
  { id: 'strict_keto', name: 'Strict Keto', mode: 'carbCap', carbCap: 20, proteinPct: 25, fatPct: 75, note: '20 g net-carb cap · remaining calories 25% protein / 75% fat.' },
  { id: 'targeted_keto', name: 'Targeted Keto', mode: 'carbCap', carbCap: 35, proteinPct: 30, fatPct: 70, note: '35 g net-carb cap · remaining calories 30% protein / 70% fat.' },
  { id: 'carnivore', name: 'Carnivore', mode: 'carbCap', carbCap: 0, proteinPct: 35, fatPct: 65, note: '0 g net-carb cap · calories 35% protein / 65% fat.' },
  { id: 'ketovore', name: 'Ketovore', mode: 'carbCap', carbCap: 25, proteinPct: 30, fatPct: 70, note: '25 g net-carb cap · remaining calories 30% protein / 70% fat.' },
  { id: 'low_carb', name: 'Low-Carb / Primal', mode: 'carbCap', carbCap: 75, proteinPct: 35, fatPct: 65, note: '75 g net-carb cap · remaining calories 35% protein / 65% fat.' },
  {
    id: 'food_pyramid',
    name: '2025–2030 Food Pyramid',
    mode: 'weight',
    fatPct: 30,
    note: 'Protein 1.4 g/kg (1.2–1.6 range) · fat 30% of calories (20–35%) · carbs take the rest. Optional caps: saturated fat and added sugars under 10% each.',
  },
  { id: 'recomp', name: 'High-Protein / Recomp', mode: 'split', proteinPct: 35, carbPct: 35, fatPct: 30, note: '35% protein / 35% carbs / 30% fat.' },
  { id: 'balanced', name: 'Balanced', mode: 'split', proteinPct: 25, carbPct: 45, fatPct: 30, note: '25% protein / 45% carbs / 30% fat.' },
  { id: 'mediterranean', name: 'Mediterranean', mode: 'split', proteinPct: 20, carbPct: 45, fatPct: 35, note: '20% protein / 45% carbs / 35% fat.' },
  { id: 'pescatarian', name: 'Pescatarian', mode: 'split', proteinPct: 25, carbPct: 45, fatPct: 30, note: '25% protein / 45% carbs / 30% fat.' },
  { id: 'pollotarian', name: 'Pollotarian', mode: 'split', proteinPct: 30, carbPct: 40, fatPct: 30, note: '30% protein / 40% carbs / 30% fat.' },
  { id: 'vegetarian', name: 'Vegetarian', mode: 'split', proteinPct: 20, carbPct: 50, fatPct: 30, note: '20% protein / 50% carbs / 30% fat.' },
  { id: 'vegan', name: 'Vegan', mode: 'split', proteinPct: 20, carbPct: 55, fatPct: 25, note: '20% protein / 55% carbs / 25% fat.' },
  { id: 'endurance', name: 'Endurance', mode: 'split', proteinPct: 20, carbPct: 55, fatPct: 25, note: '20% protein / 55% carbs / 25% fat.' },
  { id: 'custom', name: 'Custom', mode: 'custom', note: 'Type grams, percent or calories for each macro; the other two follow live.' },
];

export const presetByID = (id: string) => PRESETS.find((p) => p.id === id);

export function planFromPreset(p: LifestylePreset, prev?: NutritionPlan): NutritionPlan {
  return {
    mode: p.mode,
    presetID: p.id,
    carbCap: p.carbCap ?? prev?.carbCap ?? 50,
    proteinPct: p.proteinPct ?? prev?.proteinPct ?? 30,
    fatPct: p.fatPct ?? prev?.fatPct ?? 30,
    carbPct: p.carbPct ?? prev?.carbPct ?? 40,
    proteinPerKg: prev?.proteinPerKg ?? 1.4,
    basis: prev?.basis ?? 'current',
    satFatCap: prev?.satFatCap ?? true,
    addedSugarCap: prev?.addedSugarCap ?? true,
  };
}

/** Mifflin-St Jeor or Katch-McArdle. Undefined until the inputs that formula needs are present. */
export function bmr(m: MetabolicInputs): number | undefined {
  const w = m.weightKg;
  if (!w) return undefined;
  if (m.formula === 'katch') {
    if (m.bodyFatPct === undefined) return undefined;
    return 370 + 21.6 * (1 - m.bodyFatPct / 100) * w;
  }
  if (!m.heightCm || !m.age) return undefined;
  const s = m.profile === 'male' ? 5 : m.profile === 'female' ? -161 : -78;
  return 10 * w + 6.25 * m.heightCm - 5 * m.age + s;
}

export function tdee(m: MetabolicInputs): number | undefined {
  const b = bmr(m);
  if (b === undefined) return undefined;
  return b * m.activity;
}

export function calorieEstimate(m: MetabolicInputs): number | undefined {
  const t = tdee(m);
  if (t === undefined) return undefined;
  return Math.max(0, t + m.offset);
}

export function leanMassKg(m: MetabolicInputs): number | undefined {
  if (!m.weightKg || m.bodyFatPct === undefined) return undefined;
  return m.weightKg * (1 - m.bodyFatPct / 100);
}

export function basisKg(m: MetabolicInputs | undefined, basis: NutritionPlan['basis']): number | undefined {
  if (!m) return undefined;
  if (basis === 'goal') return m.goalWeightKg ?? m.weightKg;
  if (basis === 'lean') return leanMassKg(m);
  return m.weightKg;
}

export interface MacroGrams {
  protein: number;
  netCarbs: number;
  fat: number;
  satFatMax?: number;
  addedSugarMax?: number;
}

const r0 = (v: number) => Math.max(0, Math.round(v));

/** Neutral arithmetic: turns a calorie target and a plan into gram targets. */
export function macrosFor(calories: number, plan: NutritionPlan, metabolic?: MetabolicInputs): MacroGrams | undefined {
  if (plan.mode === 'carbCap') {
    const carbKcal = plan.carbCap * KCAL.carbs;
    const remaining = Math.max(0, calories - carbKcal);
    const total = Math.max(1, plan.proteinPct + plan.fatPct);
    return {
      netCarbs: r0(plan.carbCap),
      protein: r0((remaining * (plan.proteinPct / total)) / KCAL.protein),
      fat: r0((remaining * (plan.fatPct / total)) / KCAL.fat),
    };
  }
  if (plan.mode === 'weight') {
    const kg = basisKg(metabolic, plan.basis);
    if (!kg) return undefined;
    const protein = kg * plan.proteinPerKg;
    const fatKcal = calories * (plan.fatPct / 100);
    const carbKcal = Math.max(0, calories - protein * KCAL.protein - fatKcal);
    return {
      protein: r0(protein),
      fat: r0(fatKcal / KCAL.fat),
      netCarbs: r0(carbKcal / KCAL.carbs),
      satFatMax: plan.satFatCap ? r0((calories * 0.1) / KCAL.fat) : undefined,
      addedSugarMax: plan.addedSugarCap ? r0((calories * 0.1) / KCAL.carbs) : undefined,
    };
  }
  if (plan.mode === 'split') {
    return {
      protein: r0((calories * plan.proteinPct) / 100 / KCAL.protein),
      netCarbs: r0((calories * plan.carbPct) / 100 / KCAL.carbs),
      fat: r0((calories * plan.fatPct) / 100 / KCAL.fat),
    };
  }
  return undefined;
}

export const macroKcal = (t: Pick<Targets, 'protein' | 'netCarbs' | 'fat'>) => t.protein * KCAL.protein + t.netCarbs * KCAL.carbs + t.fat * KCAL.fat;

export const macroPct = (kcal: number, target: number) => (kcal / Math.max(1, target)) * 100;
