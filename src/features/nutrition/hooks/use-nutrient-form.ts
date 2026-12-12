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
export function useNutrientForm(source?: Partial<Nutrients>) {
  const tiers = useMetricTiers();
  const microOf = (want: 'primary' | 'secondary') =>
    tiers.all
      .filter((m) => m.def.kind === 'micro' && (m.placement === want || (want === 'secondary' && m.placement === 'hidden' && source?.micros?.[m.def.key] !== undefined)))
      .map((m) => m.def);
  const primary = microOf('primary');
  const secondary = microOf('secondary');
  const list: MetricDef[] = [...primary, ...secondary];
  const [form, setForm] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const m of NUTRIENT_MACROS) {
      const v = source?.[m.key];
      out[m.key] = typeof v === 'number' ? trimNumber(v, 1) : '';
    }
    for (const m of list) out[`micro_${m.key}`] = source?.micros?.[m.key] !== undefined ? trimNumber(source.micros[m.key], 2) : '';
    return out;
  });
  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const build = (): Nutrients => {
    const micros: Record<string, number> = { ...(source?.micros ?? {}) };
    for (const m of list) {
      const v = parseNumber(form[`micro_${m.key}`] ?? '');
      if (v === undefined) delete micros[m.key];
      if (v !== undefined) micros[m.key] = v;
    }
    const num = (k: string) => parseNumber(form[k] ?? '') ?? 0;
    return {
      calories: num('calories'),
      protein: num('protein'),
      carbs: num('carbs'),
      fiberTotal: parseNumber(form.fiberTotal ?? ''),
      fiberSoluble: num('fiberSoluble'),
      fiberInsoluble: num('fiberInsoluble'),
      fat: num('fat'),
      micros,
    };
  };

  return { form, set, build, primary, secondary };
}
