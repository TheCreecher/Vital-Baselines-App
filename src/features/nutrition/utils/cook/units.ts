import type { UnitFamily } from '@/features/nutrition/types/cookbook';
import { canonicalUnit, type UnitTerm, unitForQuantity } from '@/lib/text-equivalents';

interface UnitDef {
  family: UnitFamily;
  /** How many base units one of this unit holds: g, oz, ml, tsp. */
  factor: number;
  label: string;
}

const UNITS: Record<string, UnitDef> = {
  mg: { family: 'metricMass', factor: 0.001, label: 'mg' },
  g: { family: 'metricMass', factor: 1, label: 'g' },
  kg: { family: 'metricMass', factor: 1000, label: 'kg' },
  oz: { family: 'usMass', factor: 1, label: 'oz' },
  lb: { family: 'usMass', factor: 16, label: 'lb' },
  ml: { family: 'metricVolume', factor: 1, label: 'ml' },
  l: { family: 'metricVolume', factor: 1000, label: 'L' },
  tsp: { family: 'usVolume', factor: 1, label: 'tsp' },
  tbsp: { family: 'usVolume', factor: 3, label: 'tbsp' },
  floz: { family: 'usVolume', factor: 6, label: 'fl oz' },
  cup: { family: 'usVolume', factor: 48, label: 'cup' },
  pint: { family: 'usVolume', factor: 96, label: 'pint' },
  quart: { family: 'usVolume', factor: 192, label: 'quart' },
  gallon: { family: 'usVolume', factor: 768, label: 'gallon' },
};

/** Count words the shared table folds together ("pkg", "pack" → package; "pcs" → piece). */
const COUNT_TERMS_MAP: Partial<Record<UnitTerm, string>> = { can: 'can', package: 'package', slice: 'slice', piece: 'piece', serving: 'serving' };

/** Words that count things ("2 cloves garlic"). Kept as the count's unit so cloves only add to cloves. */
export const COUNT_UNITS = ['clove', 'can', 'jar', 'package', 'bag', 'bunch', 'head', 'slice', 'piece', 'stick', 'sprig', 'pinch', 'dash', 'box', 'bottle', 'container', 'carton', 'loaf', 'fillet', 'breast', 'thigh', 'egg', 'large', 'medium', 'small', 'whole', 'handful', 'scoop', 'serving'];

/** The canonical key for a written unit ("Tablespoons" → tbsp, "T" → tbsp, "fl. oz." → floz), or undefined for a count word or nothing. */
export function unitKey(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const t = raw.trim().replace(/\.$/, '');
  if (t === '') return undefined;
  // Recipe shorthand: a capital T is a tablespoon, a small t a teaspoon, c a cup.
  if (t === 'T' || t === 'Tbsp' || t === 'TBSP') return 'tbsp';
  if (t === 't') return 'tsp';
  if (t === 'c' || t === 'C') return 'cup';
  const key = canonicalUnit(t);
  return key && UNITS[key] ? key : undefined;
}

/** A count word in canonical singular form ("cloves" → clove, "pkgs" → package), or undefined when it is not one. */
export function countUnit(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const low = raw.trim().toLowerCase().replace(/\.$/, '');
  const term = canonicalUnit(low);
  if (term && COUNT_TERMS_MAP[term]) return COUNT_TERMS_MAP[term];
  const single = singular(low);
  return COUNT_UNITS.includes(single) ? single : undefined;
}

export function singular(word: string): string {
  const w = word.trim().toLowerCase();
  if (w.length <= 3) return w;
  if (w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (/(ches|shes|sses|xes|oes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
}

/** Which family a unit belongs to. No unit, or a count word, is 'count'. */
export function familyOf(unit: string | undefined): UnitFamily {
  const k = unitKey(unit);
  return k ? UNITS[k].family : 'count';
}

/** The amount in the family's base unit (g, oz, ml, tsp), or the plain count. */
export function toBase(amount: number, unit: string | undefined): number {
  const k = unitKey(unit);
  return k ? amount * UNITS[k].factor : amount;
}

export const unitLabel = (unit: string | undefined): string | undefined => {
  const k = unitKey(unit);
  return k ? UNITS[k].label : unit;
};

/** The unit as written after a quantity: "1 cup", "2 cups", "1 can", "2 cans", "3 tbsp", "1.5 kg". */
export function unitFor(unit: string | undefined, quantity: number | undefined): string | undefined {
  if (unit === undefined || unit.trim() === '') return undefined;
  const k = unitKey(unit);
  if (k === 'l') return 'L';
  return unitForQuantity(k ?? countUnit(unit) ?? unit, quantity);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** A base amount shown in the clearest unit of its family: 1500 g → 1.5 kg, 20 oz → 1.25 lb, 9 tsp → 3 tbsp. */
export function bestUnit(base: number, family: UnitFamily): { quantity: number; unit?: string } {
  if (family === 'metricMass') return base >= 1000 ? { quantity: round2(base / 1000), unit: 'kg' } : base < 1 ? { quantity: round2(base * 1000), unit: 'mg' } : { quantity: round2(base), unit: 'g' };
  if (family === 'usMass') return base >= 16 ? { quantity: round2(base / 16), unit: 'lb' } : { quantity: round2(base), unit: 'oz' };
  if (family === 'metricVolume') return base >= 1000 ? { quantity: round2(base / 1000), unit: 'L' } : { quantity: round2(base), unit: 'ml' };
  if (family === 'usVolume') {
    if (base >= 12) return { quantity: round2(base / 48), unit: 'cup' };
    if (base >= 3) return { quantity: round2(base / 3), unit: 'tbsp' };
    return { quantity: round2(base), unit: 'tsp' };
  }
  return { quantity: round2(base) };
}

/** "1.5" → "1 1/2", "0.33" → "1/3": kitchen fractions for display, plain decimals otherwise. */
export function kitchenNumber(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  const fractions: [number, string][] = [[0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4']];
  if (frac < 0.02) return String(whole);
  for (const [v, s] of fractions) if (Math.abs(frac - v) < 0.02) return whole > 0 ? `${whole} ${s}` : s;
  return String(round2(n));
}
