import { useState } from 'react';

import { useMetricTiers } from '@/features/nutrition/hooks/use-metric-tiers';
import type { MetricDef, Nutrients } from '@/features/nutrition/types/nutrition';
import { parseNumber, trimNumber } from '@/lib/units';

export type NutrientMacroKey = 'calories' | 'protein' | 'carbs' | 'fiberTotal' | 'fiberSoluble' | 'fiberInsoluble' | 'fat';

export const NUTRIENT_MACROS: { key: NutrientMacroKey; label: string; unit: string }[] = [
  { key: 'calories', label: 'Calories', unit: 'cal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'fat', label: 'Total fat', unit: 'g' },
  { key: 'carbs', label: 'Total carbs', unit: 'g' },
  { key: 'fiberTotal', label: 'Fiber (total)', unit: 'g' },
  { key: 'fiberSoluble', label: 'Soluble fiber', unit: 'g' },
  { key: 'fiberInsoluble', label: 'Insoluble fiber', unit: 'g' },
];

/** Editable strings for every macro and every catalog micro in the profile's Primary and Secondary tiers. */
export function useNutrientForm(source?: Partial<Nutrients>, onChange?: (next: Nutrients) => void) {
  const tiers = useMetricTiers();
  const microOf = (want: 'primary' | 'secondary') =>
    tiers.all
      .filter((m) => m.def.kind === 'micro' && (m.placement === want || (want === 'secondary' && m.placement === 'hidden' && source?.micros?.[m.def.key] !== undefined)))
      .map((m) => m.def);
  const primary = microOf('primary');
  const secondary = microOf('secondary');
  const list: MetricDef[] = [...primary, ...secondary];
  const valuesFrom = (src?: Partial<Nutrients>) => {
    const out: Record<string, string> = {};
    for (const m of NUTRIENT_MACROS) {
      const v = src?.[m.key];
      out[m.key] = typeof v === 'number' ? trimNumber(v, 1) : '';
    }
    for (const m of list) out[`micro_${m.key}`] = src?.micros?.[m.key] !== undefined ? trimNumber(src.micros[m.key], 2) : '';
    return out;
  };
  const [form, setForm] = useState<Record<string, string>>(() => valuesFrom(source));
  const buildFrom = (f: Record<string, string>): Nutrients => {
    const micros: Record<string, number> = { ...(source?.micros ?? {}) };
    for (const m of list) {
      const v = parseNumber(f[`micro_${m.key}`] ?? '');
      if (v === undefined) delete micros[m.key];
      if (v !== undefined) micros[m.key] = v;
    }
    const num = (k: string) => parseNumber(f[k] ?? '') ?? 0;
    return {
      calories: num('calories'),
      protein: num('protein'),
      carbs: num('carbs'),
      fiberTotal: parseNumber(f.fiberTotal ?? ''),
      fiberSoluble: num('fiberSoluble'),
      fiberInsoluble: num('fiberInsoluble'),
      fat: num('fat'),
      micros,
    };
  };
  const set = (k: string) => (v: string) => {
    const next = { ...form, [k]: v };
    setForm(next);
    onChange?.(buildFrom(next));
  };
  const reset = (src?: Partial<Nutrients>) => setForm(valuesFrom(src));

  const build = (): Nutrients => buildFrom(form);

  return { form, set, build, reset, primary, secondary };
}
