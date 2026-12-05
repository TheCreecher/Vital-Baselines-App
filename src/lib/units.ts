import type { UnitKind, Units } from '@/features/profile/types/profile';

/** Values are stored in canonical units (lb, in, oz, mg/dL) and converted for display. */
const factors: Record<string, (u: Units) => { label: string; toDisplay: (v: number) => number; fromDisplay: (v: number) => number; digits: number }> = {
  weight: (u) =>
    u.weight === 'kg'
      ? { label: 'kg', toDisplay: (v) => v * 0.45359237, fromDisplay: (v) => v / 0.45359237, digits: 1 }
      : { label: 'lb', toDisplay: (v) => v, fromDisplay: (v) => v, digits: 1 },
  length: (u) =>
    u.length === 'cm'
      ? { label: 'cm', toDisplay: (v) => v * 2.54, fromDisplay: (v) => v / 2.54, digits: 1 }
      : { label: 'in', toDisplay: (v) => v, fromDisplay: (v) => v, digits: 2 },
  fluid: (u) => {
    if (u.fluid === 'ml') return { label: 'mL', toDisplay: (v) => v * 29.5735, fromDisplay: (v) => v / 29.5735, digits: 0 };
    if (u.fluid === 'l') return { label: 'L', toDisplay: (v) => v * 0.0295735, fromDisplay: (v) => v / 0.0295735, digits: 2 };
    return { label: 'oz', toDisplay: (v) => v, fromDisplay: (v) => v, digits: 0 };
  },
  glucose: (u) =>
    u.glucose === 'mmol'
      ? { label: 'mmol/L', toDisplay: (v) => v / 18.016, fromDisplay: (v) => v * 18.016, digits: 1 }
      : { label: 'mg/dL', toDisplay: (v) => v, fromDisplay: (v) => v, digits: 0 },
  cholesterol: (u) =>
    u.glucose === 'mmol'
      ? { label: 'mmol/L', toDisplay: (v) => v / 38.67, fromDisplay: (v) => v * 38.67, digits: 2 }
      : { label: 'mg/dL', toDisplay: (v) => v, fromDisplay: (v) => v, digits: 0 },
  triglycerides: (u) =>
    u.glucose === 'mmol'
      ? { label: 'mmol/L', toDisplay: (v) => v / 88.57, fromDisplay: (v) => v * 88.57, digits: 2 }
      : { label: 'mg/dL', toDisplay: (v) => v, fromDisplay: (v) => v, digits: 0 },
};

export interface UnitSpec {
  label: string;
  toDisplay: (v: number) => number;
  fromDisplay: (v: number) => number;
  digits: number;
}

export function unitSpec(kind: UnitKind | undefined, fixed: string | undefined, units: Units, digits = 1): UnitSpec {
  const f = kind ? factors[kind] : undefined;
  if (f) return f(units);
  return { label: fixed ?? '', toDisplay: (v) => v, fromDisplay: (v) => v, digits };
}

export function trimNumber(v: number, digits: number): string {
  if (!Number.isFinite(v)) return '—';
  const fixed = v.toFixed(digits);
  if (!fixed.includes('.')) return fixed;
  return fixed.replace(/\.?0+$/, '');
}

export function formatNumber(v: number, digits = 0): string {
  if (!Number.isFinite(v)) return '—';
  return v.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

export function parseNumber(text: string): number | undefined {
  const cleaned = text.replace(/,/g, '').trim();
  if (cleaned === '' || cleaned === '-' || cleaned === '+' || cleaned === '.') return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}
