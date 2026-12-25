import { type AliasIndex, findLabels, isHeading, symbolAtStart } from '@/features/nutrition/utils/parse/aliases';
import { type CleanLine, cleanLine, normalizeText } from '@/features/nutrition/utils/parse/normalize';
import { readHeader, stripIgnored } from '@/features/nutrition/utils/parse/parse-text';
import { parseServingLine } from '@/features/nutrition/utils/parse/serving';
import { ENERGY_UNIT_SRC } from '@/lib/text-equivalents';

/** One food in a paste that lists several, with only its own lines. */
export interface SplitItem {
  name: string;
  text: string;
}

export interface SplitResult {
  /** Two or more foods, or empty when the paste reads as one food. */
  items: SplitItem[];
  /** "Total" lines left out so the foods are not counted twice. */
  totals: string[];
}

// "Total fat" and "Total carbohydrate" are label rows inside a food, not a meal total.
const TOTAL_RE = /^(?:(?:meal|day|daily|grand|overall|combined|lunch|dinner|breakfast|snack)\s+)?(?:totals?|sum|altogether)\b(?!\s+(?:fat|carbs?|carbohydrates?|sugars?|fib(?:er|re)|protein|sodium|cholesterol)\b)/i;
const ENERGY_RE = new RegExp(`\\d+(?:\\.\\d+)?\\s*(?:${ENERGY_UNIT_SRC})\\b`, 'gi');
const MASS_RE = new RegExp(`\\d+(?:\\.\\d+)?\\s*(?:${ENERGY_UNIT_SRC}|mcg|µg|ug|milligrams?|mg|grams?|g)\\b`, 'i');
const NUMBER_RE = /\d+(?:\.\d+)?/g;
const VOLUME_RE = /\d+(?:\.\d+)?\s*(?:fl[.\s-]*oz|fluid\s+ounces?|millilit(?:er|re)s?|ml|cl|l|lit(?:er|re)s?|oz|ounces?|cups?|pints?|pt|quarts?|qt|gallons?|gal)\b/gi;
const COLON_RE = /[:=]/g;
const DASH_RE = /\s[-–—]\s/;
const LETTERS = /[A-Za-zÀ-ÿ].*[A-Za-zÀ-ÿ]/;

const tidyName = (s: string) =>
  s
    .replace(/^(?:item|name|food|drink|product)\s*:\s*/i, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^[\s,;:|=-]+|[\s,;:|=–—-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const withoutParens = (s: string) => s.replace(/\([^)]*\)/g, ' ');

/** The text with everything inside parentheses blanked to spaces, so positions still line up. */
function maskParens(s: string): string {
  let depth = 0;
  let out = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    out += depth > 0 ? ' ' : ch;
    if (ch === ')' && depth > 0) depth--;
  }
  return out;
}

export interface SplitOptions {
  /** Drinks: a volume ("12 fl oz", "355 mL") counts as one of a line's values. */
  volume?: boolean;
}

/**
 * Where the first nutrient starts: a label, or an amount with a nutrient unit (or a volume, for drinks).
 * Words in parentheses are order notes, not nutrients: "Fries (Extra Salt): 480 cal" starts at 480.
 */
function firstNutrient(raw: string, index: AliasIndex, opts: SplitOptions): number | undefined {
  const text = maskParens(raw);
  const label = findLabels(text, index)[0]?.start;
  const mass = text.search(MASS_RE);
  const vol = opts.volume ? text.search(new RegExp(VOLUME_RE.source, 'i')) : -1;
  const found = [label, mass >= 0 ? mass : undefined, vol >= 0 ? vol : undefined].filter((n): n is number => n !== undefined);
  return found.length === 0 ? undefined : Math.min(...found);
}

/** Text that names a food: letters, no nutrient labels, not a heading, serving or column line. */
function isName(text: string, cl: CleanLine | null, index: AliasIndex, opts: SplitOptions = {}): boolean {
  const t = tidyName(text);
  if (opts.volume && new RegExp(VOLUME_RE.source, 'i').test(withoutParens(t)) && /^\d/.test(t)) return false;
  const outer = withoutParens(t).replace(/\s+/g, ' ').trim();
  if (t.length < 2 || outer.length > 80 || t.length > 160 || !LETTERS.test(t)) return false;
  if (TOTAL_RE.test(t)) return false;
  if (findLabels(outer, index).length > 0 || symbolAtStart(t, index)) return false;
  if (MASS_RE.test(withoutParens(t)) || new RegExp(ENERGY_RE.source, 'i').test(t)) return false;
  const stripped = stripIgnored(t);
  if (stripped === '' || isHeading(stripped)) return false;
  if (parseServingLine(t)) return false;
  if (/^(?:amount|per|serving|servings|pour|par|nutrient|ingredients?)\b/i.test(t)) return false;
  if (cl && readHeader(cl, index)) return false;
  return true;
}

/** "Eggs (2 large): 140 kcal, 12 g protein" → the name and the nutrient part, or undefined. */
function oneLiner(cl: CleanLine, index: AliasIndex, opts: SplitOptions): SplitItem | undefined {
  const text = cl.text;
  const at = firstNutrient(text, index, opts);
  if (at === undefined || at === 0) return undefined;
  // The separator is outside parentheses: the last ":" or "=" before the numbers, else a spaced dash.
  const before = maskParens(text.slice(0, at));
  const colons = [...before.matchAll(COLON_RE)].filter((m) => (m.index ?? 0) > 0);
  const dash = before.match(DASH_RE);
  const sepAt = colons.length > 0 ? colons[colons.length - 1].index : dash?.index;
  const cut = sepAt !== undefined && sepAt > 0 ? sepAt : at;
  const head = text.slice(0, cut);
  const rest = text.slice(cut).replace(/^\s*(?::|=|[-–—])\s*/, '');
  if (!isName(head, null, index)) return undefined;
  const numbers = rest.match(NUMBER_RE) ?? [];
  const volumes = opts.volume ? (rest.match(VOLUME_RE) ?? []).length : 0;
  const nutrients = findLabels(rest, index).length + (rest.match(ENERGY_RE) ?? []).length + volumes;
  // A drink line may be only a volume ("Water: 16 fl oz"); a food line needs two values.
  const need = volumes > 0 ? 1 : 2;
  if (numbers.length < need || nutrients < need) return undefined;
  return { name: tidyName(head), text: rest };
}

const isTotal = (cl: CleanLine) => TOTAL_RE.test(tidyName(cl.cells[0] ?? cl.text)) || TOTAL_RE.test(tidyName(cl.text));

/** A | or tab table whose header row names nutrients and whose first column names foods. */
function tableHeader(cl: CleanLine, index: AliasIndex): string[] | undefined {
  if (!cl.aligned || cl.cells.length < 3) return undefined;
  const [first, ...rest] = cl.cells;
  if (findLabels(first, index).length > 0 || /\d/.test(first)) return undefined;
  const named = rest.filter((c) => findLabels(c, index).length > 0 || /^(?:k?cals?|kj|energy)\b/i.test(c.trim()));
  if (named.length < 2 || rest.some((c) => /\d/.test(c.replace(/\([^)]*\)/g, '')))) return undefined;
  return cl.cells.map((c) => (/^(?:k?cals?|energy)\b/i.test(c.trim()) && findLabels(c, index).length === 0 ? `Calories ${c}` : c));
}

/**
 * Splits a paste that lists several foods, each with its own amounts, into one piece per food,
 * so values from different foods are never read as the same label printed twice. Reads three
 * layouts: one line per food, a name line followed by its nutrient lines, and a table with a
 * food column. Anything that does not clearly list two or more foods comes back empty and is
 * read as one food, as before.
 */
export function splitItems(raw: string, index: AliasIndex, opts: SplitOptions = {}): SplitResult {
  const items: SplitItem[] = [];
  const totals: string[] = [];
  let block: { name: string; lines: string[]; total: boolean } | null = null;
  let preamble = false;
  let table: string[] | undefined;

  const close = () => {
    if (block && !block.total && block.lines.length > 0) items.push({ name: block.name, text: block.lines.join('\n') });
    block = null;
  };

  for (const rawLine of normalizeText(raw)) {
    const cl = cleanLine(rawLine);
    if (!cl) continue;

    const header = table ? undefined : tableHeader(cl, index);
    if (header) {
      close();
      table = header;
      continue;
    }
    if (table && cl.aligned && cl.cells.length >= 2) {
      const cols = table;
      if (isTotal(cl)) {
        totals.push(cl.raw);
        continue;
      }
      const name = tidyName(cl.cells[0] ?? '');
      if (name === '' || !LETTERS.test(name)) continue;
      const lines = cl.cells.slice(1).map((v, j) => (v.trim() === '' || cols[j + 1] === undefined ? '' : `${cols[j + 1]} ${v}`)).filter((l) => l !== '');
      if (lines.length > 0) items.push({ name, text: lines.join('\n') });
      continue;
    }

    if (isTotal(cl) && (items.length > 0 || block !== null)) {
      close();
      totals.push(cl.raw);
      block = { name: '', lines: [], total: true };
      continue;
    }
    const one = oneLiner(cl, index, opts);
    if (one) {
      close();
      items.push(one);
      continue;
    }
    if (isName(cl.text, cl, index, opts)) {
      close();
      block = { name: tidyName(cl.text), lines: [], total: false };
      continue;
    }
    if (block === null) {
      const vol = opts.volume && new RegExp(VOLUME_RE.source, 'i').test(cl.text);
      if (/\d/.test(cl.text) && (findLabels(cl.text, index).length > 0 || MASS_RE.test(cl.text) || vol)) preamble = true;
      continue;
    }
    const current: { lines: string[] } = block;
    current.lines.push(rawLine);
  }
  close();

  if (items.length < 2 || preamble) return { items: [], totals: [] };
  return { items, totals };
}
