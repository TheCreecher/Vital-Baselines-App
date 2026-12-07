import type { MarkerDef } from '@/features/labs/types/labs';

/** Lowercase, fold micro signs, drop punctuation and spacing. */
function baseFold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[µμ]/g, 'u')
    .replace(/[^a-z0-9%]+/g, '');
}

/**
 * Fold a printed test name for alias matching only. Letter l and digit 1, letter o and digit 0,
 * are swapped symmetrically so a misread "HbAlc" or "C02" still meets its alias.
 */
export function foldName(s: string): string {
  return baseFold(s).replace(/l/g, '1').replace(/o/g, '0');
}

const UNIT_ALIASES: [RegExp, string][] = [
  [/^(iu|u)\/l$/i, 'U/L'],
  [/^(10\^3|10\(3\)|x10e3|10e3|10\*3|x10\^3|x10\*3|k|thou|thous)\/(u|µ|μ)l$/i, 'K/µL'],
  [/^\/mm3$|^\/mm³$|^cells\/mm3$|^cells\/mm³$/i, 'K/µL'],
  [/^(10\^6|10\(6\)|x10e6|10e6|10\*6|x10\^6|x10\*6|m|mil|mill)\/(u|µ|μ)l$/i, 'M/µL'],
  [/^mcg\/dl$/i, 'µg/dL'],
  [/^mcg\/l$/i, 'µg/L'],
  [/^ug\/dl$/i, 'µg/dL'],
  [/^ug\/l$/i, 'µg/L'],
  [/^(u|µ|μ)iu\/ml$/i, 'µIU/mL'],
  [/^miu\/ml$/i, 'mIU/mL'],
  [/^mg\/dl$/i, 'mg/dL'],
  [/^ml\/min\/1\.73\s*m(2|²|\^2)$/i, 'mL/min/1.73m²'],
  [/^mmol\/l$/i, 'mmol/L'],
  [/^meq\/l$/i, 'mmol/L'],
  [/^g\/dl$/i, 'g/dL'],
  [/^ng\/ml$/i, 'ng/mL'],
  [/^ng\/dl$/i, 'ng/dL'],
  [/^pg\/ml$/i, 'pg/mL'],
  [/^nmol\/l$/i, 'nmol/L'],
  [/^mg\/l$/i, 'mg/L'],
  [/^fl$/i, 'fL'],
  [/^pg$/i, 'pg'],
  [/^%$/, '%'],
];

/** Map a whole printed unit to the catalog spelling. Partial matches are never rewritten. */
export function normalizeUnit(raw: string): string {
  const u = raw.trim().replace(/\s+/g, '');
  if (u === '') return '';
  for (const [re, out] of UNIT_ALIASES) {
    if (re.test(u)) return out;
  }
  return u.replace(/^uL$/i, 'µL').replace(/\/uL$/i, '/µL').replace(/^mcg/i, 'µg');
}

/** Whether a printed unit can be stored under a marker without guessing a conversion. */
export function unitsCompatible(printed: string, marker: MarkerDef): boolean {
  const a = normalizeUnit(printed);
  if (a === '') return true;
  const b = normalizeUnit(marker.unit);
  if (a.toLowerCase() === b.toLowerCase()) return true;
  if (marker.unitKind === 'glucose' || marker.unitKind === 'cholesterol' || marker.unitKind === 'triglycerides') return a === 'mg/dL' || a === 'mmol/L';
  if (b === 'ratio' || b === '') return a.toLowerCase() === 'ratio';
  return false;
}

export type MarkerMatch = { key: string } | { ambiguous: string[] };

/**
 * Find the catalog marker a printed name refers to. The longest matching name wins. When the same
 * printed name belongs to several markers ("Neutrophils" is both a percent and an absolute count),
 * the printed unit decides; with no unit, or a unit that fits more than one, every candidate is
 * returned so the person picks.
 */
export function resolveMarker(printedName: string, printedUnit: string, markers: MarkerDef[]): MarkerMatch | undefined {
  const name = foldName(printedName);
  if (name === '') return undefined;
  let best: MarkerDef[] = [];
  let bestLen = 0;
  for (const mk of markers) {
    const names = [mk.label, mk.short ?? '', mk.key, ...(mk.aliases ?? [])];
    for (const n of names) {
      const f = foldName(n);
      if (f === '' || f !== name) continue;
      if (f.length > bestLen) {
        best = [mk];
        bestLen = f.length;
        continue;
      }
      if (f.length === bestLen && !best.some((c) => c.key === mk.key)) best.push(mk);
    }
  }
  if (best.length === 0) return undefined;
  if (best.length === 1) return { key: best[0].key };
  const unit = normalizeUnit(printedUnit);
  if (unit === '') return { ambiguous: best.map((m) => m.key) };
  const fits = best.filter((c) => normalizeUnit(c.unit).toLowerCase() === unit.toLowerCase());
  if (fits.length === 1) return { key: fits[0].key };
  const loose = best.filter((c) => unitsCompatible(unit, c));
  if (loose.length === 1) return { key: loose[0].key };
  return { ambiguous: (loose.length > 1 ? loose : best).map((m) => m.key) };
}

/** The single marker a printed name resolves to, or undefined when none or several fit. */
export function matchMarker(printedName: string, printedUnit: string, markers: MarkerDef[]): MarkerDef | undefined {
  const r = resolveMarker(printedName, printedUnit, markers);
  if (!r || 'ambiguous' in r) return undefined;
  return markers.find((m) => m.key === r.key);
}
