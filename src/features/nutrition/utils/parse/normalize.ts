/** A pasted line after cleanup, with what the cleanup learned about it. */
export interface CleanLine {
  text: string;
  raw: string;
  indent: number;
  /** "of which", "includes", "+": a sub-line of the row above. */
  sub: boolean;
  /** Split into cells: | or tab tables, or runs of 2+ spaces. */
  cells: string[];
  /** Cells came from | or tabs, so their positions line up with the header's. */
  aligned: boolean;
}

const SUB_PREFIX = /^(?:of which|dont|incl\.?|includes|including|inkl\.?|davon)\s*[:,-]?\s*/i;

/** Unicode and spacing cleanup that never changes meaning. */
export function normalizeText(raw: string): string[] {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[   ]/g, ' ')
    .replace(/μ/g, 'µ')
    .replace(/[‐-―−]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/％/g, '%')
    .split('\n');
}

/** Common OCR misreads inside amounts: O→0, l/I→1, rng→mg, mcq→mcg, kca1→kcal. */
export function fixOCR(line: string): string {
  let s = line;
  for (let i = 0; i < 3; i++) {
    const before = s;
    s = s
      .replace(/(\d)[Oo](?=[\d.,\s%]|rn|m|g|k|$)/g, '$10')
      .replace(/(^|[\s(])[Oo](?=\.\d)/g, '$10')
      .replace(/(^|[\s(])[Oo](?=\s?(?:g|mg|mcg|kcal)\b)/g, '$10')
      .replace(/(\d)[lI](?=\d)/g, '$11')
      .replace(/(^|[\s(])[lI](?=\d)/g, '$11')
      .replace(/(\d)[lI](?=\s?(?:%|g\b|mg\b|mcg\b))/g, '$11');
    if (s === before) break;
  }
  return s
    .replace(/(\d\s?)rng\b/g, '$1mg')
    .replace(/(\d\s?)rncg\b/g, '$1mcg')
    .replace(/(\d\s?)mcq\b/g, '$1mcg')
    .replace(/(\d\s?)kca[1l]\b/gi, '$1kcal')
    .replace(/(\d\s?)q\b/g, '$1g');
}

/** Decimal commas ("2,5 g") become dots; thousands commas ("1,200 mg") are dropped. */
export function fixNumbers(line: string): string {
  return line
    .replace(/(\d),(\d{3})(?!\d)/g, '$1$2')
    .replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2');
}

const stripDecor = (s: string) =>
  s
    .replace(/\*\*|__|`/g, '')
    .replace(/^[\s>*\-•·+–▪◦‣]+(?=\S)/, '')
    .replace(/[*†‡§¹²³]+/g, ' ')
    .replace(/\s+:/g, ':')
    .trim();

const MD_SEPARATOR = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** One pasted line → cleaned text plus indentation, sub-line and cell info. */
export function cleanLine(raw: string): CleanLine | null {
  if (MD_SEPARATOR.test(raw)) return null;
  const indent = (raw.match(/^[ \t]*/)?.[0] ?? '').replace(/\t/g, '  ').length;
  const lead = raw.trimStart();
  const plusSub = /^\+\s/.test(lead);
  // "Fiber 3gProtein 10g": two lines pasted without the break between them.
  const fixed = fixNumbers(fixOCR(raw)).replace(/(\d\s*(?:mcg|mg|µg|ug|g|kcal|kj|iu|ml|%))(?=[A-Z][a-z])/g, '$1; ');
  const aligned = /\|/.test(fixed) || /\t/.test(fixed.trim());
  const rawCells = aligned
    ? fixed.trim().replace(/^\|/, '').replace(/\|$/, '').split(/\s*[|\t]\s*/)
    : fixed.trim().split(/\s{2,}/);
  const cells = rawCells.map(stripDecor).filter((c) => aligned || c !== '');
  const joined = cells.filter((c) => c !== '').join(' ');
  let text = stripDecor(joined).replace(/^(?:item|name|food|drink|product)\s*:\s*/i, '');
  let sub = plusSub;
  if (SUB_PREFIX.test(text)) {
    sub = true;
    text = text.replace(SUB_PREFIX, '');
    cells[0] = (cells[0] ?? '').replace(SUB_PREFIX, '');
  }
  if (text === '') return null;
  return { text, raw: raw.trim(), indent, sub, cells, aligned };
}

/**
 * Splits a single line that lists several nutrients ("Protein 30g, Carbs 40g; Fat 10g") into one
 * segment each. Only lines with two or more amounts split, so an ingredients list stays whole.
 */
export function splitSegments(text: string): string[] {
  const amounts = text.match(/\d+(?:\.\d+)?\s*(?:kcal|kj|cal|mcg|µg|ug|mg|g|iu|ml|%)\b/gi) ?? [];
  if (amounts.length < 2) return [text];
  const parts = text.split(/\s*;\s*|\s+·\s+|,\s+(?![^()]*\))/).map((p) => p.trim()).filter(Boolean);
  return parts.length > 1 ? parts : [text];
}
