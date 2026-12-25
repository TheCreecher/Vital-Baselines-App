import { resolveRange, statusOf, type RangeStatus } from '@/features/labs/store/labs-store';
import type { LabResult, MarkerDef, Range } from '@/features/labs/types/labs';
import type { Units } from '@/features/profile/types/profile';
import { trimNumber, unitSpec, type UnitSpec } from '@/lib/units';

export function markerSpec(marker: MarkerDef, units: Units): UnitSpec {
  return unitSpec(marker.unitKind, marker.unit, units, marker.digits ?? 1);
}

export function fmtValue(v: number | undefined, spec: UnitSpec): string {
  if (v === undefined) return '—';
  return Number(trimNumber(spec.toDisplay(v), spec.digits)).toLocaleString('en-US', { maximumFractionDigits: spec.digits });
}

export function fmtRange(r: Range, spec: UnitSpec): string {
  if (r.low !== undefined && r.high !== undefined) return `${fmtValue(r.low, spec)} – ${fmtValue(r.high, spec)}`;
  if (r.low !== undefined) return `${r.lowInclusive === false ? '>' : '≥'} ${fmtValue(r.low, spec)}`;
  if (r.high !== undefined) return `${r.highInclusive === false ? '<' : '≤'} ${fmtValue(r.high, spec)}`;
  const text = (r.text ?? '').trim();
  if (text !== '') return text;
  return 'No range';
}

/** 0..1 position of a value on a track that pads the normal band by a quarter on each side. */
export function rangePosition(v: number, r: Range): number {
  let lo: number;
  let hi: number;
  if (r.low !== undefined && r.high !== undefined) {
    const span = Math.max(1e-6, r.high - r.low);
    lo = r.low - span * 0.25;
    hi = r.high + span * 0.25;
  } else if (r.low !== undefined) {
    lo = r.low * 0.5;
    hi = r.low * 2;
  } else if (r.high !== undefined) {
    lo = 0;
    hi = r.high * 1.5;
  } else {
    return 0.5;
  }
  return Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1)));
}

export interface MarkerReading {
  marker: MarkerDef;
  spec: UnitSpec;
  range: Range;
  value?: number;
  /** Printed qualitative result ("Nonreactive") when the report has no number. */
  textValue?: string;
  /** The flag or marker printed beside the result ("H", "L", "A", "★"), copied as printed. */
  printedFlag?: 'H' | 'L' | 'A' | '★';
  prior?: number;
  status?: RangeStatus;
  pct?: number;
  tone: 'mint' | 'rose' | 'muted';
  vsRange: string;
  /** The range came from the latest report rather than the profile or catalog. */
  fromReport?: boolean;
}

/** Whether a move is worth flagging: away from the middle of the range while near or past a bound. */
function toneFor(value: number, prior: number | undefined, r: Range, status: RangeStatus): MarkerReading['tone'] {
  if (prior === undefined) return status === 'Within Range' ? 'mint' : 'rose';
  if (r.low !== undefined && r.high !== undefined) {
    const mid = (r.low + r.high) / 2;
    const away = Math.abs(value - mid) > Math.abs(prior - mid);
    const q = (r.high - r.low) * 0.25;
    const edge = value < r.low + q || value > r.high - q;
    return away && edge ? 'rose' : 'mint';
  }
  if (r.low !== undefined) return value < prior && value < r.low * 1.25 ? 'rose' : 'mint';
  if (r.high !== undefined) return value > prior && value > r.high * 0.75 ? 'rose' : 'mint';
  return 'muted';
}

export function readMarker(marker: MarkerDef, latest: LabResult | undefined, prior: LabResult | undefined, overrides: Record<string, Range> | undefined, units: Units): MarkerReading {
  const spec = markerSpec(marker, units);
  const { fromReport, ...range } = resolveRange(marker, latest, overrides);
  const value = latest?.values[marker.key];
  const before = prior?.values[marker.key];
  const textValue = latest?.textValues?.[marker.key];
  const printedFlag = latest?.flags?.[marker.key];
  if (value === undefined) {
    if (textValue !== undefined) return { marker, spec, range, textValue, printedFlag, tone: 'muted', vsRange: '', fromReport };
    return { marker, spec, range, printedFlag, tone: 'muted', vsRange: '', fromReport };
  }
  const status = statusOf(value, range);
  const pct = before !== undefined && before !== 0 ? ((value - before) / before) * 100 : undefined;
  let vsRange = 'Within range';
  if (status === 'Above Range' && range.high !== undefined) vsRange = `${fmtValue(value - range.high, spec)} above high`;
  if (status === 'Below Range' && range.low !== undefined) vsRange = `${fmtValue(range.low - value, spec)} below low`;
  return { marker, spec, range, value, prior: before, status, pct, printedFlag, tone: toneFor(value, before, range, status), vsRange, fromReport };
}
