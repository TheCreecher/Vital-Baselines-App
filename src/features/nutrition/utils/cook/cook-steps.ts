import { leadingAmount } from '@/features/nutrition/utils/cook/ingredient-line';

const UNIT_SECONDS: [RegExp, number][] = [
  [/^(?:hours?|hrs?|h)\b/i, 3600],
  [/^(?:minutes?|mins?|m)\b/i, 60],
  [/^(?:seconds?|secs?|s)\b/i, 1],
];

/**
 * The first time a step names, in seconds: "15 min", "1 hour", "1 1/2 hours", "1 hr 20 min", "1h30",
 * "30 seconds". A range ("10-12 minutes") uses the lower number. Undefined when the step names no time.
 */
export function stepTimer(step: string): number | undefined {
  const text = step.replace(/½/g, ' 1/2').replace(/(\d)\s*h(\d{1,2})\b/gi, '$1 h $2 m');
  const re = /(\d+(?:[.,]\d+)?(?:\s+\d+\s*\/\s*\d+|\s*\/\s*\d+)?)\s*(?:(?:-|–|to)\s*\d+(?:[.,]\d+)?\s*)?(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/gi;
  let total = 0;
  let lastEnd = -1;
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0;
    // Only join parts that sit next to each other ("1 hr 20 min"), not times far apart in the sentence.
    if (lastEnd >= 0 && !/^\s*(?:and\s+)?$/i.test(text.slice(lastEnd, start))) break;
    const amount = leadingAmount(m[1]).amount;
    const unit = UNIT_SECONDS.find(([u]) => u.test(m[2]));
    if (amount === undefined || !unit) break;
    total += amount * unit[1];
    lastEnd = start + m[0].length;
  }
  return total > 0 ? Math.round(total) : undefined;
}

/** 905 → "15:05", 3725 → "1:02:05". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** Text with one step per line or numbered steps → the ordered steps, numbering removed. */
export function splitSteps(text: string): string[] {
  return text
    .split(/\n+/)
    .map((l) => l.replace(/^\s*(?:step\s*\d+[:.)]?|\d+[.)]|[-*•])\s*/i, '').trim())
    .filter((l) => l !== '');
}
