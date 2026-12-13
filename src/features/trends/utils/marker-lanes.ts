/** Height of one badge row on the chart, in points (text-xs line plus vertical padding, plus a gap). */
export const LANE_STEP = 24;
const MAX_LANES = 3;
const GAP = 6;

/**
 * Badge width, kept on the generous side: icon, padding and about 7.6 pt per character at text-xs.
 * Measured on Android, "Magnesium" draws at about 97 pt and "Eye exam" at about 85 pt.
 */
export const badgeWidth = (label: string) => 30 + label.length * 7.6;

/**
 * Left and right edges of a badge anchored at x. Badges on the right half grow leftward
 * from their marker (as drawn), so the same rule decides overlap.
 */
export function badgeSpan(at: number, width: number, chartWidth: number): [number, number] {
  if (at > chartWidth / 2) {
    const right = Math.min(chartWidth, at + 44);
    return [right - width, right];
  }
  const left = Math.max(0, at - 44);
  return [left, left + width];
}

/**
 * Greedy lanes: each badge, left to right, takes the first row where it clears the last badge
 * in that row. When all rows are taken it returns -1, and the caller folds it into the badge before it.
 */
export function assignLanes(spans: [number, number][]): number[] {
  const ends: number[] = [];
  return spans.map(([l, r]) => {
    const lane = ends.findIndex((e) => l >= e + GAP);
    if (lane >= 0) {
      ends[lane] = r;
      return lane;
    }
    if (ends.length < MAX_LANES) {
      ends.push(r);
      return ends.length - 1;
    }
    return -1;
  });
}

/** Badge text: the marker label, plus how many others share its day or had no room. */
export const pillLabel = (label: string, extra: number) => (extra > 0 ? `${label} +${extra}` : label);
