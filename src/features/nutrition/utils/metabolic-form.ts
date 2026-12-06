import { DEFAULT_TARGETS } from '@/features/nutrition/store/nutrition-store';
import type { Imperial, MetabolicForm, MetabolicInputs, Targets } from '@/features/nutrition/types/nutrition';
import { DEFAULT_METABOLIC, PRESETS, calorieEstimate, macrosFor, planFromPreset, presetByID } from '@/features/nutrition/utils/plan';
import type { Units } from '@/features/profile/types/profile';
import { parseNumber, trimNumber } from '@/lib/units';

export const LB_KG = 0.45359237;
export const IN_CM = 2.54;

export const imperialOf = (units: Units): Imperial => ({ w: units.weight === 'lb', h: units.length === 'in' });

/** Stored metabolic inputs (kg, cm) as editable strings in the profile's own units. */
export function toForm(m: MetabolicInputs, imperial: Imperial): MetabolicForm {
  const w = (kg?: number) => (kg === undefined ? '' : trimNumber(imperial.w ? kg / LB_KG : kg, 1));
  return {
    height: m.heightCm === undefined ? '' : trimNumber(imperial.h ? m.heightCm / IN_CM : m.heightCm, 1),
    weight: w(m.weightKg),
    goalWeight: w(m.goalWeightKg),
    age: m.age === undefined ? '' : String(m.age),
    bodyFat: m.bodyFatPct === undefined ? '' : trimNumber(m.bodyFatPct, 1),
    offset: String(m.offset),
    profile: m.profile,
    activity: m.activity,
    formula: m.formula,
    goal: m.goal,
  };
}

/** The editable form back to stored units. Blank or unreadable fields become undefined. */
export function fromForm(f: MetabolicForm, imperial: Imperial): MetabolicInputs {
  const kg = (s: string) => {
    const v = parseNumber(s);
    if (v === undefined) return undefined;
    return imperial.w ? v * LB_KG : v;
  };
  const h = parseNumber(f.height);
  return {
    heightCm: h === undefined ? undefined : imperial.h ? h * IN_CM : h,
    weightKg: kg(f.weight),
    goalWeightKg: kg(f.goalWeight),
    age: parseNumber(f.age),
    bodyFatPct: parseNumber(f.bodyFat),
    offset: parseNumber(f.offset) ?? 0,
    profile: f.profile,
    activity: f.activity,
    formula: f.formula,
    goal: f.goal,
  };
}

/** Defaults with only the fields that are actually set laid over them, so a blank never erases a default. */
export function buildMetabolic(patch: Partial<MetabolicInputs>): MetabolicInputs {
  const set = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as Partial<MetabolicInputs>;
  return { ...DEFAULT_METABOLIC, ...set };
}

/** A weight logged in lb, shown in the profile's weight unit. */
export const lbToDisplay = (lb: number, imperial: Imperial) => trimNumber(imperial.w ? lb : lb * LB_KG, 1);

/**
 * Targets from metabolic inputs and a lifestyle preset: the calorie estimate (or the default when inputs are
 * missing), kept inside the preset's calorie range the same way the Daily targets sheet does, then the preset's grams.
 */
export function targetsFrom(metabolic: MetabolicInputs, presetID: string): { targets: Targets; estimated: boolean } {
  const preset = presetByID(presetID) ?? PRESETS[0];
  const plan = planFromPreset(preset);
  const est = calorieEstimate(metabolic);
  const base = est === undefined ? DEFAULT_TARGETS.calories : Math.round(est);
  const range = preset.kcalRange;
  const calories = range && (base < range[0] || base > range[1]) ? range[1] : base;
  const grams = macrosFor(calories, plan, metabolic);
  const upper: Record<string, number> = { ...(DEFAULT_TARGETS.upper ?? {}) };
  if (grams?.satFatMax !== undefined) upper.sat_fat = grams.satFatMax;
  if (grams?.addedSugarMax !== undefined) upper.added_sugar = grams.addedSugarMax;
  return {
    estimated: est !== undefined,
    targets: {
      ...DEFAULT_TARGETS,
      calories,
      protein: grams?.protein ?? DEFAULT_TARGETS.protein,
      netCarbs: grams?.netCarbs ?? DEFAULT_TARGETS.netCarbs,
      fat: grams?.fat ?? DEFAULT_TARGETS.fat,
      upper,
      plan,
      metabolic,
    },
  };
}
