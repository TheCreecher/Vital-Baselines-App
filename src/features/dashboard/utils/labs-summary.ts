import type { LabStatusRow, LabStatusSummary } from '@/features/dashboard/types/dashboard';
import type { ResolvedRange } from '@/features/dashboard/types/range';
import { withinRange } from '@/features/dashboard/utils/range';
import { resolveRange as resolveRefRange, statusOf } from '@/features/labs/store/labs-store';
import type { CustomMarker, LabResult, Range } from '@/features/labs/types/labs';
import { MARKERS } from '@/features/labs/utils/lab-catalog';
import { fmtValue, markerSpec } from '@/features/labs/utils/lab-display';
import type { Units } from '@/features/profile/types/profile';
import { localTime } from '@/lib/dates';

/**
 * The latest result for each marker dated inside the range, tagged Below / Within / Above Range against
 * the range printed on that report, else the profile's override, else the catalog. A marker without a
 * numeric bound is counted separately, never tagged.
 */
export function labStatus(results: LabResult[], custom: CustomMarker[], overrides: Record<string, Range> | undefined, profileID: string, r: ResolvedRange, units: Units): LabStatusSummary {
  const inRange = results
    .filter((x) => x.profileID === profileID && withinRange(localTime(x.date.slice(0, 10)), r))
    .sort((a, b) => b.date.localeCompare(a.date));
  const markers = [...MARKERS, ...custom.filter((c) => c.profileID === profileID)];
  const out: LabStatusSummary = { below: 0, within: 0, above: 0, noRange: 0, rows: [] };
  for (const marker of markers) {
    const latest = inRange.find((x) => typeof x.values[marker.key] === 'number');
    if (!latest) continue;
    const value = latest.values[marker.key];
    const range = resolveRefRange(marker, latest, overrides);
    if (range.low === undefined && range.high === undefined) {
      out.noRange += 1;
      continue;
    }
    const status = statusOf(value, range);
    const row: LabStatusRow = { key: marker.key, label: marker.short ?? marker.label, value: fmtValue(value, markerSpec(marker, units)), status, date: latest.date, printedFlag: latest.flags?.[marker.key] };
    if (status === 'Below Range') out.below += 1;
    if (status === 'Above Range') out.above += 1;
    if (status === 'Within Range') out.within += 1;
    out.rows.push(row);
  }
  return out;
}
