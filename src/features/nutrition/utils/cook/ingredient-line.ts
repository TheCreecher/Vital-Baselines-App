import type { IngredientLine } from '@/features/nutrition/types/cookbook';
import { countUnit, unitKey } from '@/features/nutrition/utils/cook/units';

const UNICODE: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875, '⅕': 0.2, '⅙': 1 / 6 };

/** Reads "1", "1.5", "1/2", "1 1/2", "1½", "½" at the start of a string. Returns the number and what is left. */
export function leadingAmount(text: string): { amount?: number; rest: string } {
  const t = text.replace(/(\d)([½¼¾⅓⅔⅛⅜⅝⅞⅕⅙])/g, '$1 $2').trimStart();
  const uni = `[${Object.keys(UNICODE).join('')}]`;
  const patterns: [RegExp, (m: RegExpMatchArray) => number][] = [
    [/^(\d+)\s+(\d+)\s*\/\s*(\d+)/, (m) => Number(m[1]) + Number(m[2]) / Number(m[3])],
    [/^(\d+)\s*\/\s*(\d+)/, (m) => Number(m[1]) / Number(m[2])],
    [new RegExp(`^(\\d+)\\s+(${uni})`), (m) => Number(m[1]) + UNICODE[m[2]]],
    [new RegExp(`^(${uni})`), (m) => UNICODE[m[1]]],
    [/^(\d+(?:[.,]\d+)?)/, (m) => Number(m[1].replace(',', '.'))],
  ];
  for (const [re, read] of patterns) {
    const m = t.match(re);
    if (!m) continue;
    const amount = read(m);
    if (!Number.isFinite(amount) || amount <= 0) return { rest: text.trim() };
    // A range "2-3" or "2 to 3" keeps the first number.
    const rest = t.slice(m[0].length).replace(/^\s*(?:-|–|to\s)\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?/, '');
    return { amount, rest: rest.trim() };
  }
  return { rest: text.trim() };
}

/**
 * One ingredient line → amount, unit, name. Handles "1 1/2 cups rolled oats", "200g chicken",
 * "3 eggs", "2 cloves garlic, minced", "1 (14 oz) can black beans", "Salt to taste", bullets and numbering.
 */
export function parseIngredientLine(raw: string): IngredientLine | undefined {
  let t = raw.replace(/^\s*(?:[-*•·▪◦]|\d+[.)])\s+/, '').replace(/^\s*\[[ xX]?\]\s*/, '').trim();
  if (t === '') return undefined;
  const { amount, rest } = leadingAmount(t);
  if (amount === undefined) return { name: cleanName(t) };
  t = rest;
  // "1 (14 oz) can beans": the bracket is a package size, the count unit is "can".
  t = t.replace(/^\(([^)]*)\)\s*/, '');
  const unitMatch = t.match(/^(fl[.\s-]*oz\.?|fluid\s+ounces?|[A-Za-z]+\.?)(?=\s|$|,)/);
  if (unitMatch) {
    const word = unitMatch[1];
    const key = unitKey(word);
    const count = key ? undefined : countUnit(word);
    const restAfter = t.slice(unitMatch[0].length).replace(/^\s*(?:of\s+)?/, '').trim();
    if (key && restAfter !== '') return { amount, unit: key === 'l' ? 'L' : key === 'floz' ? 'fl oz' : key, name: cleanName(restAfter) };
    // A count word that names the thing itself ("3 eggs") stays as the name, with no unit.
    if (count && restAfter !== '' && !['egg'].includes(count)) return { amount, unit: count, name: cleanName(restAfter) };
  }
  return { amount, name: cleanName(t) };
}

function cleanName(t: string): string {
  return t.replace(/\s+/g, ' ').replace(/^[,;:\s]+|[,;:\s]+$/g, '').trim();
}
