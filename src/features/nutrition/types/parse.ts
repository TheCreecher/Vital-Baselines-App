/** How a parsed value came to be, shown as a small badge on its review row. */
export type ParseBadge = 'converted' | 'derived' | 'ambiguous' | 'dvOnly' | 'inferred' | 'conflict';

export type ColumnKind = 'serving' | 'per100' | 'container' | 'dv';

/** One column of a pasted table or label ("Per serving", "Per 100 g", "%DV"). */
export interface ParseColumn {
  id: string;
  kind: ColumnKind;
  label: string;
  grams?: number;
  ml?: number;
  /** Position among the cells of the header line, when it was a | or tab table. */
  cell?: number;
}

/** A metric the parser can write: a Nutrients macro field or a micro key. */
export interface ParseTarget {
  key: string;
  kind: 'macro' | 'micro';
  label: string;
  unit: string;
}

/** One way to read an IU amount for a vitamin whose IU depends on its form. */
export interface FormOption {
  id: string;
  label: string;
  /** Catalog units per IU. */
  factor: number;
}

export interface ParsedRow {
  id: string;
  key: string;
  kind: 'macro' | 'micro';
  label: string;
  /** Catalog unit every value in this row is already in. */
  unit: string;
  /** Column id → amount in the catalog unit. */
  values: Record<string, number>;
  /** Printed %DV, kept for reference; never used when an amount is printed. */
  dv?: number;
  /** %DV-only row: the amount at the FDA reference daily value, offered as a conversion. */
  dvAmount?: number;
  /** IU rows for vitamin A or E: column id → raw IU, read with the form the user picks. */
  rawIU?: Record<string, number>;
  forms?: FormOption[];
  /** Form picked from the label text ("as retinyl palmitate"), still shown for confirmation. */
  suggestedForm?: string;
  badges: ParseBadge[];
  notes: string[];
  /** The line as pasted. */
  line: string;
  /** Calculated from other rows (natural sugars, sugar alcohol total); recomputed live in review. */
  derived?: boolean;
}

export interface UnmatchedLine {
  id: string;
  line: string;
  hasNumber: boolean;
}

export interface ServingParse {
  label?: string;
  grams?: number;
  ml?: number;
  perContainer?: number;
}

export interface ParseResult {
  rows: ParsedRow[];
  columns: ParseColumn[];
  defaultColumn: string;
  serving: ServingParse;
  unmatched: UnmatchedLine[];
  /** Headings and label boilerplate that were recognised and skipped. */
  skipped: string[];
  notes: string[];
  printedNetCarbs?: number;
}

/** What the user changed on the review sheet, applied on top of the ParseResult. */
export interface ReviewState {
  column: string;
  multiplier: number;
  /** Row id → edited value text, in the row's unit and the chosen column. */
  edits: Record<string, string>;
  excluded: Record<string, boolean>;
  /** Metric key → row id kept when two rows disagree. */
  conflictPick: Record<string, string>;
  /** Row id → FormOption id. */
  formPick: Record<string, string>;
  /** Row id → convert the printed %DV with the FDA reference value. */
  dvConvert: Record<string, boolean>;
}
