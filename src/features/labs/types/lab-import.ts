/** One candidate result read from report text, before review. Values are as printed. */
export interface ParsedLabRow {
  id: string;
  name: string;
  /** Numeric value as printed. Undefined for a printed qualitative result ("Nonreactive"). */
  value?: number;
  valueText: string;
  /** "< 0.5", "<= 0.5" or "> 90" as printed; the number is kept and the comparator is noted on the saved range. */
  comparator?: '<' | '>' | '<=' | '>=';
  /** Printed qualitative result ("Nonreactive", "Negative"), when the report has no number. */
  textValue?: string;
  flag?: 'H' | 'L' | 'A' | '★';
  /** Normalized printed unit, or '' when none was printed. */
  unit: string;
  rangeText: string;
  line: string;
}

export interface ParsedLabReport {
  rows: ParsedLabRow[];
  date: Date;
  dateFound: boolean;
  /** The printed date was in the future and was moved to today. */
  dateClamped: boolean;
  /** Lines that looked like they could hold a result but were left out, with the reason. */
  skipped: SkippedLine[];
  /** The laboratory or health system name, when one is printed. */
  labName?: string;
  /** The ordering clinician or provider, when one is printed. */
  orderingClinician?: string;
  /** The collection date and time as printed, when one is found. */
  collectedAt?: string;
}

export type SkipReason = 'heading' | 'legend' | 'grid' | 'label' | 'echo' | 'unreadable' | 'boilerplate' | 'date';

export interface SkippedLine {
  line: string;
  reason: SkipReason;
}

/** A row as the person edits it in the review step. */
export interface ImportRow {
  id: string;
  printedName: string;
  markerKey?: string;
  valueText: string;
  comparator?: '<' | '>' | '<=' | '>=';
  /** Printed qualitative result ("Nonreactive"), when the report has no number. */
  textValue?: string;
  flag?: ParsedLabRow['flag'];
  unit: string;
  rangeText: string;
  included: boolean;
  /** Markers the printed name could mean when the unit does not decide it. */
  candidates?: string[];
  /** Added by hand in the review step because the parser missed it. */
  manual?: boolean;
}
