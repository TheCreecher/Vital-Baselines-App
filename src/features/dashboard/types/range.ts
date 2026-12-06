export type RangeID = 'Today' | '7D' | '30D' | '90D' | '6M' | '1Y' | 'All' | 'Custom';

/** Custom bounds as local calendar days (YYYY-MM-DD). Either order is accepted. */
export interface CustomRange {
  from: string;
  to: string;
}

export interface ResolvedRange {
  id: RangeID;
  /** Inclusive epoch-ms bounds. `start` is -Infinity for All. */
  start: number;
  end: number;
  /** Calendar days covered; Infinity for All. */
  days: number;
  /** The equal-length period right before this one; null for All. */
  prior: { start: number; end: number } | null;
  label: string;
}
