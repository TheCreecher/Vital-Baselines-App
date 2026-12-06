import type { ResolvedRange } from '@/features/dashboard/types/range';
import { trimNumber } from '@/lib/units';

const periodName = (r: ResolvedRange) => (r.id === 'Today' ? 'yesterday' : `the previous ${r.days} ${r.days === 1 ? 'day' : 'days'}`);

/**
 * Plain arithmetic against the prior period: "+1.2 lb vs the previous 7 days", "No change vs yesterday".
 * Never judges the direction; undefined when the range has no prior period (All).
 */
export function deltaText(current: number | undefined, prior: number | undefined, unit: string, digits: number, r: ResolvedRange): string | undefined {
  if (!r.prior) return undefined;
  if (current === undefined) return undefined;
  if (prior === undefined) return r.id === 'Today' ? 'Nothing logged yesterday' : `Nothing logged in ${periodName(r)}`;
  const diff = current - prior;
  const shown = trimNumber(Math.abs(diff), digits);
  if (Number(shown) === 0) return `No change vs ${periodName(r)}`;
  const sign = diff > 0 ? '+' : '−';
  return `${sign}${shown}${unit ? ` ${unit}` : ''} vs ${periodName(r)}`;
}
