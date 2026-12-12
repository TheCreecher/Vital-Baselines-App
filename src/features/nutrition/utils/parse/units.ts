import type { FormOption } from '@/features/nutrition/types/parse';

/** Units as they show up on labels, folded to one spelling. */
export type PrintedUnit = 'kcal' | 'kJ' | 'g' | 'mg' | 'µg' | 'IU' | 'ml' | 'fl oz' | '%';

export function canonUnit(u: string): PrintedUnit | undefined {
  const t = u.trim().replace(/\.$/, '');
  if (/^(kcal|cal|calories|kcals)$/i.test(t)) return 'kcal';
  if (/^kj$/i.test(t)) return 'kJ';
  if (/^(mcg|µg|ug|μg)$/i.test(t)) return 'µg';
  if (/^mg$/i.test(t)) return 'mg';
  if (/^(g|gr|grams?)$/i.test(t)) return 'g';
  if (/^iu$/i.test(t)) return 'IU';
  if (/^(ml|mL)$/i.test(t)) return 'ml';
  if (/^fl\.?\s?oz$/i.test(t)) return 'fl oz';
  if (t === '%') return '%';
  return undefined;
}

const MASS_IN_G: Record<string, number> = { g: 1, mg: 1e-3, 'µg': 1e-6 };

export const KJ_PER_KCAL = 4.184;
export const IU_PER_UG_VITAMIN_D = 40;
export const ML_PER_FL_OZ = 29.5735;
/** mg of sodium in 1 g of salt, as the EU label rule prints it (salt = sodium × 2.5). */
export const SODIUM_MG_PER_G_SALT = 393.4;
export const FOLIC_ACID_TO_DFE = 1.7;

export const VITAMIN_A_FORMS: FormOption[] = [
  { id: 'retinol', label: 'Retinol / retinyl (supplement or fortified)', factor: 0.3 },
  { id: 'bc_supp', label: 'Beta-carotene, supplement', factor: 0.15 },
  { id: 'bc_food', label: 'Beta-carotene, in food', factor: 0.05 },
];

export const VITAMIN_E_FORMS: FormOption[] = [
  { id: 'natural', label: 'Natural (d-alpha-tocopherol)', factor: 0.67 },
  { id: 'synthetic', label: 'Synthetic (dl-alpha-tocopherol)', factor: 0.45 },
];

export interface Converted {
  value: number;
  converted: boolean;
}

/**
 * A printed amount in the catalog unit, or undefined when the two can't be converted without
 * knowing more (IU for vitamin A or E, grams for calories).
 */
export function toCatalogUnit(amount: number, from: PrintedUnit, to: string, key: string): Converted | undefined {
  if (from === to) return { value: amount, converted: false };
  if (key === 'calories') {
    if (from === 'kJ') return { value: amount / KJ_PER_KCAL, converted: true };
    return undefined;
  }
  if (from === 'IU') {
    if (key === 'vitamin_d') return { value: amount / IU_PER_UG_VITAMIN_D, converted: true };
    return undefined;
  }
  if (to === 'fl oz') {
    if (from === 'ml') return { value: amount / ML_PER_FL_OZ, converted: true };
    if (MASS_IN_G[from] !== undefined) return { value: (amount * MASS_IN_G[from]) / ML_PER_FL_OZ, converted: true };
    return undefined;
  }
  const a = MASS_IN_G[from];
  const b = MASS_IN_G[to];
  if (a === undefined || b === undefined) return undefined;
  return { value: (amount * a) / b, converted: true };
}

/** Rounded for display without losing small trace amounts. */
export function roundAmount(v: number): number {
  if (v === 0) return 0;
  const abs = Math.abs(v);
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : abs >= 1 ? 2 : 3;
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

/** FDA reference daily values (adults and children 4+), in catalog units, for converting a printed %DV. */
export const FDA_DV: Record<string, number> = {
  fat: 78, sat_fat: 20, cholesterol: 300, sodium: 2300, carbs: 275, fiberTotal: 28, added_sugar: 50, protein: 50,
  vitamin_d: 20, calcium: 1300, iron: 18, potassium: 4700, vitamin_a: 900, vitamin_c: 90, vitamin_e: 15,
  vitamin_k: 120, b1: 1.2, b2: 1.3, b3: 16, b6: 1.7, b9: 400, b12: 2.4, b7: 30, b5: 5, phosphorus: 1250,
  iodine: 150, magnesium: 420, zinc: 11, selenium: 55, copper: 0.9, manganese: 2.3, chromium: 35,
  molybdenum: 45, chloride: 2300, choline: 550,
};
