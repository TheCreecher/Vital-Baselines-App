import type { LogEntry } from '@/features/log/types/log';
import { MS } from '@/lib/dates';

export const PAP_WINDOWS = ['30', '90', '365'] as const;
export type PapWindow = (typeof PAP_WINDOWS)[number];

const KEYS = ['ahi', 'oai', 'cai', 'mai', 'hi', 'rera', 'awakenings', 'pressure_min', 'pressure_max', 'pressure_wake', 'pressure_p95', 'pap_usage', 'leak_avg', 'leak_p95', 'leak_max', 'spo2_avg', 'spo2_min', 'spo2_below90'] as const;
export type PapKey = (typeof KEYS)[number];

export interface PapSummary {
  source: 'nights' | 'report';
  nights: number;
  reportDate?: string;
  /** Share of nights with 4 h or more of use. */
  compliance?: number;
  values: Partial<Record<PapKey, number>>;
  /** Lowest SpO₂ across the window, not the average of nightly minimums. */
  spo2Nadir?: number;
}

export function papSummary(entries: LogEntry[], window: PapWindow, now: number): PapSummary {
  const start = now - Number(window) * MS.day;
  const inWindow = entries.filter((e) => new Date(e.measuredAt).getTime() >= start);
  const report = inWindow
    .filter((e) => e.values.pap_report === `${window}-day report`)
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt))[0];
  if (report) {
    const values: Partial<Record<PapKey, number>> = {};
    for (const k of KEYS) {
      const v = report.values[k];
      if (typeof v === 'number') values[k] = v;
    }
    return { source: 'report', nights: Number(window), reportDate: report.measuredAt, values, spo2Nadir: values.spo2_min };
  }
  const nights = inWindow.filter((e) => typeof e.values.ahi === 'number' && (e.values.pap_report === undefined || e.values.pap_report === 'One night'));
  const values: Partial<Record<PapKey, number>> = {};
  for (const k of KEYS) {
    const vals = nights.map((e) => e.values[k]).filter((v): v is number => typeof v === 'number');
    if (vals.length) values[k] = vals.reduce((a, b) => a + b, 0) / vals.length;
  }
  const usage = nights.map((e) => e.values.pap_usage).filter((v): v is number => typeof v === 'number');
  const mins = nights.map((e) => e.values.spo2_min).filter((v): v is number => typeof v === 'number');
  return {
    source: 'nights',
    nights: nights.length,
    compliance: usage.length ? usage.filter((u) => u >= 4).length / usage.length : undefined,
    values,
    spo2Nadir: mins.length ? Math.min(...mins) : undefined,
  };
}
