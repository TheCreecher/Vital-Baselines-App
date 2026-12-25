import type { IconName } from '@/components/icon-badge';
import type { RangeStatus } from '@/features/labs/store/labs-store';
import type { DoseTally } from '@/features/doses/types/doses';

/** One metric reduced to a value per calendar day (YYYY-MM-DD → display-unit value). */
export interface DailySeries {
  id: string;
  label: string;
  icon: IconName;
  group: string;
  unit: string;
  digits: number;
  /** total: the day's values add up (water, steps, calories); value: one reading per day (weight, BP). */
  mode: 'total' | 'value';
  days: Record<string, number>;
}

export interface MetricSummary {
  id: string;
  label: string;
  icon: IconName;
  group: string;
  unit: string;
  digits: number;
  /** Today's value, or the average of logged days in the range. */
  value?: number;
  caption: string;
  /** Factual comparison with the prior period, or undefined for All. */
  delta?: string;
  daysLogged: number;
}

export interface LabStatusRow {
  key: string;
  label: string;
  value: string;
  status: RangeStatus;
  date: string;
  /** The flag or marker printed on the report, copied as printed. */
  printedFlag?: 'H' | 'L' | 'A' | '★';
}

export interface LabStatusSummary {
  below: number;
  within: number;
  above: number;
  /** Markers with a result in range but no numeric reference range to compare against. */
  noRange: number;
  rows: LabStatusRow[];
}

export interface DoseSummary {
  meds: number;
  tally: DoseTally;
}
