import type { MarkerDef, RefRange } from '@/features/labs/types/labs';
import { markerSpec } from '@/features/labs/utils/lab-display';
import { normalizeUnit } from '@/features/labs/utils/lab-import/normalize';
import { parseRange } from '@/features/labs/utils/lab-import/parse-range';
import type { Units } from '@/features/profile/types/profile';
import { unitSpec, type UnitSpec } from '@/lib/units';

/**
 * How to read a number printed in `printedUnit` for this marker. Glucose and lipids are the only kinds that convert
 * (mg/dL and mmol/L); everything else is stored as printed. No printed unit means the profile's own display units.
 */
export function printedSpec(marker: MarkerDef, printedUnit: string, units: Units): UnitSpec {
  const u = normalizeUnit(printedUnit);
  const k = marker.unitKind;
  const converts = k === 'glucose' || k === 'cholesterol' || k === 'triglycerides';
  if (converts && u === 'mmol/L') return unitSpec(k, marker.unit, { ...units, glucose: 'mmol' }, marker.digits ?? 1);
  if (converts && u === 'mg/dL') return unitSpec(k, marker.unit, { ...units, glucose: 'mgdl' }, marker.digits ?? 1);
  return markerSpec(marker, units);
}

/** A printed range in canonical units, with any "< X" result noted in its text. */
export function canonicalRange(rangeText: string, spec: UnitSpec, note?: string): RefRange | undefined {
  const ref = parseRange(rangeText);
  if (!ref) return undefined;
  const hasBounds = ref.low !== undefined || ref.high !== undefined;
  return {
    ...ref,
    ...(ref.low !== undefined ? { low: spec.fromDisplay(ref.low) } : {}),
    ...(ref.high !== undefined ? { high: spec.fromDisplay(ref.high) } : {}),
    ...(note && hasBounds ? { text: `${ref.text ?? ''} · ${note}`.trim() } : {}),
  };
}
