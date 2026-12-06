import type { RefRange } from '@/features/labs/types/labs';

const NUM = String.raw`(-?\d+(?:[.,]\d+)?)`;

function toNum(s: string): number {
  return Number.parseFloat(s.replace(',', '.'));
}

const UPPER: [RegExp, boolean][] = [
  [new RegExp(String.raw`^(?:<\s*or\s*=|<=|≤|=<)\s*${NUM}`, 'i'), true],
  [new RegExp(String.raw`^<\s*${NUM}`, 'i'), false],
  [new RegExp(String.raw`^(?:up\s*to|less\s*than\s*or\s*equal\s*to)\s*${NUM}`, 'i'), true],
  [new RegExp(String.raw`^(?:below|less\s*than|under)\s*${NUM}`, 'i'), false],
];

const LOWER: [RegExp, boolean][] = [
  [new RegExp(String.raw`^(?:>\s*or\s*=|>=|≥|=>)\s*${NUM}`, 'i'), true],
  [new RegExp(String.raw`^>\s*${NUM}`, 'i'), false],
  [new RegExp(String.raw`^(?:at\s*least|greater\s*than\s*or\s*equal\s*to)\s*${NUM}`, 'i'), true],
  [new RegExp(String.raw`^(?:above|greater\s*than|over)\s*${NUM}`, 'i'), false],
];

const TWO_SIDED = new RegExp(String.raw`^${NUM}\s*(?:-|–|—|to)\s*${NUM}$`, 'i');

/**
 * Read a printed reference range. Numbers stay in the units they were printed in; the caller converts.
 * Anything that is not a clear number range is kept as text only, so it is shown but never used for status.
 */
export function parseRange(raw: string): RefRange | undefined {
  const s = raw.trim().replace(/\s+/g, ' ');
  if (s === '') return undefined;
  const two = TWO_SIDED.exec(s);
  if (two) {
    const a = toNum(two[1]);
    const b = toNum(two[2]);
    return { low: Math.min(a, b), high: Math.max(a, b), text: s };
  }
  const rest = (m: RegExpExecArray) => s.slice(m[0].length).trim();
  for (const [re, inclusive] of UPPER) {
    const m = re.exec(s);
    if (m && !/\d/.test(rest(m))) return { high: toNum(m[1]), ...(inclusive ? {} : { highInclusive: false }), text: s };
  }
  for (const [re, inclusive] of LOWER) {
    const m = re.exec(s);
    if (m && !/\d/.test(rest(m))) return { low: toNum(m[1]), ...(inclusive ? {} : { lowInclusive: false }), text: s };
  }
  return { text: s };
}
