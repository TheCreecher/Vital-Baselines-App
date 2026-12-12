import type { MealFlag, Nutrients } from '@/features/nutrition/types/nutrition';
import type { ParsedRow, ParseResult, ParseTarget, ReviewState } from '@/features/nutrition/types/parse';
import { derivedRows } from '@/features/nutrition/utils/parse/parse-text';
import { parseNumber } from '@/lib/units';

export function initialReview(result: ParseResult): ReviewState {
  return { column: result.defaultColumn, multiplier: 1, edits: {}, excluded: {}, conflictPick: {}, formPick: {}, dvConvert: {} };
}

/** The value a row contributes for the chosen column, before the serving multiplier. */
export function rowBaseValue(row: ParsedRow, review: ReviewState): number | undefined {
  const edit = review.edits[row.id];
  if (edit !== undefined) return parseNumber(edit);
  if (row.badges.includes('dvOnly')) return review.dvConvert[row.id] ? row.dvAmount : undefined;
  const raw = row.rawIU?.[review.column];
  if (raw !== undefined && row.forms) {
    const pick = review.formPick[row.id] ?? row.suggestedForm;
    const f = row.forms.find((o) => o.id === pick) ?? row.forms[0];
    return raw * f.factor;
  }
  return row.values[review.column];
}

/** Rows that count: not excluded, and the kept side of any conflict. Derived rows recomputed live. */
export function activeRows(result: ParseResult, review: ReviewState, extra: ParsedRow[], targets: ParseTarget[]): ParsedRow[] {
  const printed = [...result.rows.filter((r) => !r.derived), ...extra];
  const firstOf: Record<string, string> = {};
  for (const r of printed) firstOf[r.key] = firstOf[r.key] ?? r.id;
  const kept = printed.filter((r) => {
    if (review.excluded[r.id]) return false;
    if (!r.badges.includes('conflict')) return true;
    return (review.conflictPick[r.key] ?? firstOf[r.key]) === r.id;
  });
  // Live derived values follow the user's edits, so feed the edited values in under the chosen column.
  const asEdited = kept.map((r) => {
    const v = rowBaseValue(r, review);
    return { ...r, values: v === undefined ? {} : { [review.column]: v } };
  });
  return [...kept, ...derivedRows(asEdited, targets)];
}

export interface Assembled {
  /** Per the chosen column, times the multiplier: what gets logged. */
  nutrients: Nutrients;
  /** Per the chosen column at 1x, kept on the meal so the serving can be changed later. */
  base: Nutrients;
  flags: MealFlag[];
  count: number;
}

const empty = (): Nutrients => ({ calories: 0, protein: 0, carbs: 0, fat: 0, fiberSoluble: 0, fiberInsoluble: 0, micros: {} });
const MACROS = new Set(['calories', 'protein', 'carbs', 'fat', 'fiberSoluble', 'fiberInsoluble', 'fiberTotal']);

/**
 * Review rows → the nutrients to save. Derived rows are shown but not stored: the app recomputes
 * natural sugars and the sugar alcohol total from what is stored.
 */
export function assemble(result: ParseResult, review: ReviewState, extra: ParsedRow[], targets: ParseTarget[]): Assembled {
  const base = empty();
  const flags = new Set<MealFlag>();
  let count = 0;
  for (const r of activeRows(result, review, extra, targets)) {
    if (r.derived) {
      flags.add('derived');
      continue;
    }
    const v = rowBaseValue(r, review);
    if (v === undefined || !Number.isFinite(v)) continue;
    count++;
    if (r.badges.includes('converted') || (r.badges.includes('dvOnly') && review.dvConvert[r.id])) flags.add('converted');
    if (r.rawIU?.[review.column] !== undefined) flags.add('converted');
    if (MACROS.has(r.key)) {
      const k = r.key as 'calories' | 'protein' | 'carbs' | 'fat' | 'fiberSoluble' | 'fiberInsoluble' | 'fiberTotal';
      base[k] = (base[k] ?? 0) + v;
      continue;
    }
    base.micros[r.key] = (base.micros[r.key] ?? 0) + v;
  }
  const round = (x: number) => Math.round(x * 1000) / 1000;
  const scale = (n: Nutrients, by: number): Nutrients => {
    const micros: Record<string, number> = {};
    for (const [k, v] of Object.entries(n.micros)) micros[k] = round(v * by);
    return {
      calories: round(n.calories * by),
      protein: round(n.protein * by),
      carbs: round(n.carbs * by),
      fat: round(n.fat * by),
      fiberSoluble: round(n.fiberSoluble * by),
      fiberInsoluble: round(n.fiberInsoluble * by),
      fiberTotal: n.fiberTotal === undefined ? undefined : round(n.fiberTotal * by),
      micros,
    };
  };
  return { nutrients: scale(base, review.multiplier), base: scale(base, 1), flags: [...flags], count };
}
