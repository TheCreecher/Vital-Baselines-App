export type BodyFatSex = 'male' | 'female';

export interface BodyFatResult {
  pct?: number;
  /** Set when the inputs can't produce a number, or the number falls outside 2–70%. */
  problem?: string;
}

const MIN_PCT = 2;
const MAX_PCT = 70;

function inRange(pct: number): BodyFatResult {
  if (!Number.isFinite(pct)) return { problem: 'Those inputs don’t produce a number. Check each one.' };
  if (pct < MIN_PCT || pct > MAX_PCT) return { problem: `Works out to ${pct.toFixed(1)}%, outside the 2–70% this estimate covers. Check the inputs.` };
  return { pct: Math.round(pct * 10) / 10 };
}

/** Deurenberg (1991): 1.20 × BMI + 0.23 × age − 10.8 × sex − 5.4, sex 1 for male, 0 for female. */
export function deurenberg(heightCm: number | undefined, weightKg: number | undefined, age: number | undefined, sex: BodyFatSex): BodyFatResult {
  if (!heightCm || !weightKg || !age || heightCm <= 0 || weightKg <= 0 || age <= 0) return { problem: 'Needs height, weight and age.' };
  const m = heightCm / 100;
  const bmi = weightKg / (m * m);
  return inRange(1.2 * bmi + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4);
}

/** U.S. Navy circumference method, every length in inches. Women also need the hip. */
export function navy(heightIn: number | undefined, waistIn: number | undefined, neckIn: number | undefined, hipIn: number | undefined, sex: BodyFatSex): BodyFatResult {
  if (!heightIn || !waistIn || !neckIn || heightIn <= 0 || waistIn <= 0 || neckIn <= 0) return { problem: 'Needs height, waist and neck.' };
  if (sex === 'female' && (!hipIn || hipIn <= 0)) return { problem: 'Needs the hip measurement too.' };
  if (waistIn <= neckIn) return { problem: 'Waist must be larger than neck for this method.' };
  if (sex === 'male') return inRange(86.01 * Math.log10(waistIn - neckIn) - 70.041 * Math.log10(heightIn) + 36.76);
  return inRange(163.205 * Math.log10(waistIn + (hipIn ?? 0) - neckIn) - 97.684 * Math.log10(heightIn) - 78.387);
}
