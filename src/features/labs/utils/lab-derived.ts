import type { LabResult } from '@/features/labs/types/labs';

export interface DerivedLine {
  key: string;
  label: string;
  value: number;
  unit: string;
  formula: string;
  digits: number;
}

interface Formula {
  key: string;
  label: string;
  unit: string;
  formula: string;
  digits: number;
  inputs: string[];
  calc: (v: Record<string, number>) => number | undefined;
}

const div = (a: number, b: number) => (b === 0 ? undefined : a / b);

/** Plain arithmetic on values already on one report. No clinical estimates (no eCrCl). */
const FORMULAS: Formula[] = [
  { key: 'anion_gap', label: 'Anion gap', unit: 'mmol/L', formula: 'Na − (Cl + CO₂)', digits: 0, inputs: ['sodium', 'chloride', 'co2'], calc: (v) => v.sodium - (v.chloride + v.co2) },
  { key: 'bun_creat', label: 'BUN/Creatinine ratio', unit: 'ratio', formula: 'BUN ÷ creatinine', digits: 0, inputs: ['bun', 'creatinine'], calc: (v) => div(v.bun, v.creatinine) },
  { key: 'globulin', label: 'Globulin', unit: 'g/dL', formula: 'Total protein − albumin', digits: 1, inputs: ['protein', 'albumin'], calc: (v) => v.protein - v.albumin },
  { key: 'ag_ratio', label: 'A/G ratio', unit: 'ratio', formula: 'Albumin ÷ (total protein − albumin)', digits: 1, inputs: ['protein', 'albumin'], calc: (v) => div(v.albumin, v.protein - v.albumin) },
  { key: 'non_hdl', label: 'Non-HDL cholesterol', unit: 'mg/dL', formula: 'Total cholesterol − HDL', digits: 0, inputs: ['total_chol', 'hdl'], calc: (v) => v.total_chol - v.hdl },
  { key: 'chol_hdl', label: 'Cholesterol/HDL ratio', unit: 'ratio', formula: 'Total cholesterol ÷ HDL', digits: 1, inputs: ['total_chol', 'hdl'], calc: (v) => div(v.total_chol, v.hdl) },
  { key: 'ldl_hdl', label: 'LDL/HDL ratio', unit: 'ratio', formula: 'LDL ÷ HDL', digits: 1, inputs: ['ldl', 'hdl'], calc: (v) => div(v.ldl, v.hdl) },
  { key: 'eag', label: 'Estimated average glucose', unit: 'mg/dL', formula: '28.7 × A1c − 46.7', digits: 0, inputs: ['a1c'], calc: (v) => 28.7 * v.a1c - 46.7 },
];

/** Values calculable from one result's own entries. Never saved; skipped when the report printed the marker itself. */
export function derivedLines(result: LabResult | undefined): DerivedLine[] {
  if (!result) return [];
  const v = result.values;
  const out: DerivedLine[] = [];
  for (const f of FORMULAS) {
    if (v[f.key] !== undefined) continue;
    if (!f.inputs.every((k) => Number.isFinite(v[k]))) continue;
    const value = f.calc(v);
    if (value === undefined || !Number.isFinite(value)) continue;
    out.push({ key: f.key, label: f.label, value, unit: f.unit, formula: f.formula, digits: f.digits });
  }
  return out;
}
