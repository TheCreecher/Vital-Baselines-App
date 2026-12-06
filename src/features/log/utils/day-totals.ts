import type { FieldDef, FieldValue, LogEntry } from '@/features/log/types/log';
import { dayKey } from '@/lib/dates';

export const FLUID_PARTS = ['fluid_water', 'fluid_zero', 'fluid_coffee'] as const;
export const FLUIDS_KEY = 'fluids_total';

export interface DayTotals {
  /** Saved entries on the day plus the draft, combined per field. Includes the derived fluids_total. */
  combined: Record<string, FieldValue>;
  /** The draft's share of each summed value, so the card can mark it as unsaved. */
  unsaved: Record<string, number>;
}

const num = (v: FieldValue | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** One entry's fluids: its Fluid total when typed, otherwise water + zero-sugar + coffee, so a total and its parts never count twice. */
export function entryFluid(values: Record<string, FieldValue>): number | undefined {
  const total = num(values.fluid_total);
  if (total !== undefined) return total;
  const parts = FLUID_PARTS.map((k) => num(values[k])).filter((v): v is number => v !== undefined);
  if (parts.length === 0) return undefined;
  return parts.reduce((a, b) => a + b, 0);
}

/** Combines the day's saved entries with the draft using each field's combine flag (sum, latest or average). */
export function dayTotals(entries: LogEntry[], draftValues: Record<string, FieldValue>, profileID: string, fields: FieldDef[], day: string): DayTotals {
  const saved = entries
    .filter((e) => e.profileID === profileID && dayKey(e.measuredAt) === day)
    .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  const combined: Record<string, FieldValue> = {};
  const unsaved: Record<string, number> = {};

  for (const f of fields) {
    const mode = f.combine ?? 'latest';
    const draftV = draftValues[f.key];
    if (mode === 'latest') {
      const last = [...saved].reverse().find((e) => e.values[f.key] !== undefined && e.values[f.key] !== '');
      const v = draftV !== undefined && draftV !== '' ? draftV : last?.values[f.key];
      if (v !== undefined) combined[f.key] = v;
      continue;
    }
    const savedNums = saved.map((e) => num(e.values[f.key])).filter((v): v is number => v !== undefined);
    const d = num(draftV);
    const all = d === undefined ? savedNums : [...savedNums, d];
    if (all.length === 0) continue;
    const sum = all.reduce((a, b) => a + b, 0);
    combined[f.key] = mode === 'sum' ? sum : sum / all.length;
    if (mode === 'sum' && d !== undefined && d !== 0) unsaved[f.key] = d;
  }

  const savedFluids = saved.map((e) => entryFluid(e.values)).filter((v): v is number => v !== undefined);
  const draftFluid = entryFluid(draftValues);
  const fluids = draftFluid === undefined ? savedFluids : [...savedFluids, draftFluid];
  if (fluids.length > 0) combined[FLUIDS_KEY] = fluids.reduce((a, b) => a + b, 0);
  if (draftFluid !== undefined && draftFluid !== 0) unsaved[FLUIDS_KEY] = draftFluid;

  return { combined, unsaved };
}

/** Sodium ÷ potassium from the day's totals, only when both are above zero. */
export function dayNaK(totals: DayTotals): number | undefined {
  const na = num(totals.combined.sodium);
  const k = num(totals.combined.potassium);
  if (na === undefined || k === undefined || na <= 0 || k <= 0) return undefined;
  return na / k;
}

/** The calendar day the Log screen is filling: the draft's session date when backdated, otherwise today on the screen's clock. */
export function draftDay(measuredAt: string | null, now: number): string {
  return dayKey(measuredAt ?? now);
}
