import type { CorrectionMemory, CorrectionSource } from '@/features/nutrition/types/nutrition';
import type { ParseResult, ReviewState } from '@/features/nutrition/types/parse';
import { MACRO_METRICS, MICROS } from '@/features/nutrition/utils/metric-catalog';
import { rowBaseValue } from '@/features/nutrition/utils/parse/parse-result';
import { toCatalogUnit, type PrintedUnit } from '@/features/nutrition/utils/parse/units';
import { parseNumber } from '@/lib/units';

export type UnitFamily = 'mass' | 'volume' | 'energy' | 'count' | 'percent' | 'unknown';

const MASS = new Set(['g', 'mg', 'µg', 'mcg', 'ug', 'kg']);
const VOLUME = new Set(['ml', 'l', 'fl oz', 'floz', 'fl. oz.', 'tbsp', 'tsp']);
const ENERGY = new Set(['kcal', 'cal', 'kj']);
const COUNT = new Set(['serving', 'servings', 'piece', 'pieces', 'item', 'items', 'sandwich', 'bar', 'slice', 'scoop']);

/** The kind of quantity a unit measures, so a correction can't turn grams into calories. */
export function unitFamily(unit?: string): UnitFamily {
  const u = (unit ?? '').trim().toLowerCase();
  if (u === '') return 'unknown';
  if (MASS.has(u)) return 'mass';
  if (VOLUME.has(u)) return 'volume';
  if (ENERGY.has(u)) return 'energy';
  if (COUNT.has(u)) return 'count';
  if (u === '%') return 'percent';
  return 'unknown';
}

/** True when a value in one unit can be read as the other (same family, or either unit unknown). */
export function compatibleUnits(a?: string, b?: string): boolean {
  const fa = unitFamily(a);
  const fb = unitFamily(b);
  if (fa === 'unknown' || fb === 'unknown') return true;
  return fa === fb;
}

/** A generous upper bound for one value of a metric in its catalog unit; anything above is a misread. */
export function plausibleMax(key: string, unit: string): number {
  const u = unit.toLowerCase();
  if (key === 'calories') return 5000;
  if (key === 'sodium') return 20000;
  if (key === 'potassium') return 10000;
  if (key === 'calcium') return 5000;
  if (key === 'iron') return 100;
  if (key === 'vitamin_d') return 1000;
  if (u === 'g') return 500;
  if (u === 'mg') return 10000;
  if (u === 'µg') return 10000;
  if (u === 'fl oz') return 300;
  return 100000;
}

/** Lowercase, collapse spaces and trim punctuation so the same line matches across pastes. */
export function normalizeSnippet(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:|=\-–—]+|[\s,;:|=–—-]+$/g, '')
    .trim();
}

export interface CorrectionInput {
  rawSnippet: string;
  parsedValue: number;
  parsedUnit: string;
  editedValue: number;
  editedUnit: string;
  canonicalKey: string;
  sourceType: CorrectionSource;
  profileID: string;
}

export type CorrectionCheck = { ok: true } | { ok: false; reason: 'unit-family' | 'outlier' | 'invalid' };

/** Refuses a correction that changes unit family or lands outside what one serving can hold. */
export function validateCorrection(input: CorrectionInput): CorrectionCheck {
  if (!Number.isFinite(input.editedValue) || input.editedValue < 0) return { ok: false, reason: 'invalid' };
  if (!Number.isFinite(input.parsedValue) || input.parsedValue < 0) return { ok: false, reason: 'invalid' };
  if (!compatibleUnits(input.parsedUnit, input.editedUnit)) return { ok: false, reason: 'unit-family' };
  if (input.editedValue > plausibleMax(input.canonicalKey, input.editedUnit)) return { ok: false, reason: 'outlier' };
  if (input.parsedValue > 0) {
    const ratio = input.editedValue / input.parsedValue;
    if (ratio > 10 || ratio < 0.1) return { ok: false, reason: 'outlier' };
  }
  return { ok: true };
}

export interface CorrectionMatch {
  snippet: string;
  canonicalKey: string;
  sourceType: CorrectionSource;
  profileID: string;
}

/** The active rule for this exact line and metric, if one was remembered. */
export function findCorrection(list: CorrectionMemory[], m: CorrectionMatch): CorrectionMemory | undefined {
  const snippet = normalizeSnippet(m.snippet);
  return [...list]
    .filter((c) => !c.quarantined && c.profileID === m.profileID && c.sourceType === m.sourceType && c.canonicalKey === m.canonicalKey && normalizeSnippet(c.rawSnippet) === snippet)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

/** The active rule for a line whose metric isn't known yet (an unmatched line), when exactly one exists. */
export function findCorrectionForLine(list: CorrectionMemory[], m: Omit<CorrectionMatch, 'canonicalKey'>): CorrectionMemory | undefined {
  const snippet = normalizeSnippet(m.snippet);
  const hits = list.filter((c) => !c.quarantined && c.profileID === m.profileID && c.sourceType === m.sourceType && normalizeSnippet(c.rawSnippet) === snippet);
  return hits.length === 1 ? hits[0] : undefined;
}

export interface CorrectionCtx {
  profileID: string;
  sourceType: CorrectionSource;
}

export interface RememberedEdits {
  edits: Record<string, string>;
  ids: Record<string, string>;
}

/**
 * Prefills review edits from remembered corrections. A correction is applied only when the line,
 * metric, source and profile all match and the edited unit converts to the row's catalog unit.
 */
export function rememberedEdits(result: ParseResult, list: CorrectionMemory[], ctx: CorrectionCtx): RememberedEdits {
  const edits: Record<string, string> = {};
  const ids: Record<string, string> = {};
  for (const row of result.rows) {
    if (row.derived) continue;
    const c = findCorrection(list, { snippet: row.line, canonicalKey: row.key, sourceType: ctx.sourceType, profileID: ctx.profileID });
    if (!c) continue;
    const conv = toCatalogUnit(c.editedValue, c.editedUnit as PrintedUnit, row.unit, row.key);
    if (!conv) continue;
    edits[row.id] = String(conv.value);
    ids[row.id] = c.id;
  }
  return { edits, ids };
}

/** Corrections to record from a review: every row whose edited value differs from what was parsed. */
export function correctionsFromReview(result: ParseResult, review: ReviewState, ctx: CorrectionCtx): CorrectionInput[] {
  const parsedReview: ReviewState = { ...review, edits: {} };
  const out: CorrectionInput[] = [];
  for (const row of result.rows) {
    if (row.derived) continue;
    const edit = review.edits[row.id];
    if (edit === undefined) continue;
    const edited = parseNumber(edit);
    const parsed = rowBaseValue(row, parsedReview);
    if (edited === undefined || parsed === undefined || edited === parsed) continue;
    out.push({
      rawSnippet: row.line,
      parsedValue: parsed,
      parsedUnit: row.unit,
      editedValue: edited,
      editedUnit: row.unit,
      canonicalKey: row.key,
      sourceType: ctx.sourceType,
      profileID: ctx.profileID,
    });
  }
  return out;
}

/** A readable label for a metric key ("macro:protein" → "Protein"). */
export function metricLabel(key: string): string {
  const [kind, k] = key.split(':');
  const list = kind === 'macro' ? MACRO_METRICS : MICROS;
  return list.find((m) => m.key === k)?.label ?? k ?? key;
}
