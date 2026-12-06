import type { ParsedLabReport, ParsedLabRow } from '@/features/labs/types/lab-import';
import { foldName, normalizeUnit } from '@/features/labs/utils/lab-import/normalize';

/**
 * Reads pasted or extracted lab report text into candidate rows. It only finds "name value [flag] [range] [unit]"
 * shapes; everything it returns is shown for review and nothing is saved from here.
 */

const FLAG_WORDS: Record<string, ParsedLabRow['flag']> = {
  h: 'H',
  hh: 'H',
  high: 'H',
  l: 'L',
  ll: 'L',
  low: 'L',
  a: 'A',
  abn: 'A',
  abnormal: 'A',
  '★': '★',
  '*': '★',
  '!': 'A',
};

const SKIP = /\b(page|phone|fax|dob|birth|patient|account|npi|specimen\s*id|accession|physician|ordering|provider|address|printed|final\s*report|lab\s*director|clia|sex|gender|age)\b/i;
const HEADER = /^(test|tests|component|analyte|name)\b.*\b(result|value|units?|range|interval|flag)\b/i;

const NUMBER = /^\d[\d,]*(?:\.\d+)?$|^\.\d+$/;
const UNIT_WORDS = new Set(['%', 'fl', 'pg', 'ratio', 'sec', 'seconds', 'mm/hr', 'units', 'iu', 'index']);

/** "1,234" is thousands; "5,4" or "0,85" is a decimal comma. */
export function parseLocaleNumber(raw: string): number | undefined {
  const s = raw.trim();
  if (s === '') return undefined;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
  if (/^\d+,\d+$/.test(s)) return Number(s.replace(',', '.'));
  if (/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return Number(s);
  return undefined;
}

interface ValueToken {
  value: number;
  text: string;
  comparator?: '<' | '>';
  flag?: ParsedLabRow['flag'];
}

function readValue(tok: string, next: string | undefined): { v: ValueToken; used: number } | undefined {
  let t = tok;
  let used = 1;
  let comparator: '<' | '>' | undefined;
  const cmp = /^(<=|>=|<|>|≤|≥)(.*)$/.exec(t);
  if (cmp) {
    comparator = cmp[1].startsWith('<') || cmp[1] === '≤' ? '<' : '>';
    t = cmp[2];
    if (t === '' && next !== undefined) {
      t = next;
      used = 2;
    }
  }
  let flag: ParsedLabRow['flag'];
  const glued = /^(\d[\d,]*(?:\.\d+)?)(HH|LL|H|L|A|★|\*)$/.exec(t);
  if (glued) {
    t = glued[1];
    flag = FLAG_WORDS[glued[2].toLowerCase()];
  }
  if (!NUMBER.test(t)) return undefined;
  const value = parseLocaleNumber(t);
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return { v: { value, text: t, comparator, flag }, used };
}

function isFlag(tok: string): boolean {
  const t = tok.replace(/^\((.*)\)$/, '$1').toLowerCase();
  return FLAG_WORDS[t] !== undefined;
}

function isUnit(tok: string): boolean {
  const t = tok.trim();
  if (t === '') return false;
  if (UNIT_WORDS.has(t.toLowerCase())) return true;
  return /[a-zA-Zµμ]/.test(t) && /\//.test(t) && !/^\d+\/\d+\/\d+$/.test(t) && t.length <= 16;
}

const RANGE_RE = /(?:(?:<=|>=|<|>|≤|≥)\s*\d[\d.,]*)|(?:\d[\d.,]*\s*(?:-|–|—|to)\s*\d[\d.,]*)/i;

function splitRest(rest: string): { range: string; unit: string; flag?: ParsedLabRow['flag'] } {
  let s = ` ${rest} `;
  let range = '';
  const m = RANGE_RE.exec(s);
  if (m) {
    range = m[0].trim();
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
  }
  let unit = '';
  let flag: ParsedLabRow['flag'];
  for (const tok of s.split(/\s+/).filter((x) => x !== '')) {
    if (flag === undefined && isFlag(tok)) {
      flag = FLAG_WORDS[tok.replace(/^\((.*)\)$/, '$1').toLowerCase()];
      continue;
    }
    if (unit === '' && isUnit(tok)) unit = tok;
  }
  return { range, unit: normalizeUnit(unit), flag };
}

function nameOk(name: string): boolean {
  if (name.length < 2 || name.length > 60) return false;
  if (!/[a-zA-Z]{2,}/.test(name) && !/^[a-zA-Z]\d/.test(name)) return false;
  if (SKIP.test(name) || HEADER.test(name)) return false;
  return true;
}

function parseLine(line: string): Omit<ParsedLabRow, 'id'> | undefined {
  const toks = line.split(/\s+/).filter((t) => t !== '');
  for (let i = 1; i < toks.length; i++) {
    // LabCorp prints a two-digit lab code ("01") between the name and the value.
    if (/^0\d$/.test(toks[i]) && toks[i + 1] !== undefined && readValue(toks[i + 1], toks[i + 2])) continue;
    const r = readValue(toks[i], toks[i + 1]);
    if (!r) continue;
    const name = toks
      .slice(0, i)
      .join(' ')
      .replace(/\s0\d$/, '')
      .replace(/[:.\s]+$/, '')
      .trim();
    if (!nameOk(name)) return undefined;
    const restToks = toks.slice(i + r.used);
    let flag = r.v.flag;
    if (flag === undefined && restToks[0] && isFlag(restToks[0])) {
      flag = FLAG_WORDS[restToks[0].replace(/^\((.*)\)$/, '$1').toLowerCase()];
      restToks.shift();
    }
    const rest = splitRest(restToks.join(' '));
    return {
      name,
      value: r.v.value,
      valueText: r.v.text,
      comparator: r.v.comparator,
      flag: flag ?? rest.flag,
      unit: rest.unit,
      rangeText: rest.range,
      line,
    };
  }
  return undefined;
}

function startsWithValue(line: string): boolean {
  const toks = line.split(/\s+/).filter((t) => t !== '');
  return toks.length > 0 && readValue(toks[0], toks[1]) !== undefined;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function fullYear(y: number): number {
  if (y >= 100) return y;
  return y + (y > 69 ? 1900 : 2000);
}

function valid(y: number, mo: number, d: number): Date | undefined {
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1900 || y > 2200) return undefined;
  const dt = new Date(y, mo - 1, d, 12);
  if (dt.getMonth() !== mo - 1) return undefined;
  return dt;
}

/** The first date in a line. Slashed dates use US month/day order unless the first number can't be a month. */
export function findDate(line: string): Date | undefined {
  const iso = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(line);
  if (iso) return valid(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const sl = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/.exec(line);
  if (sl) {
    const a = Number(sl[1]);
    const b = Number(sl[2]);
    const y = fullYear(Number(sl[3]));
    return a > 12 ? valid(y, b, a) : valid(y, a, b);
  }
  const mdy = /\b([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})\b/.exec(line);
  if (mdy) {
    const mo = MONTHS.indexOf(mdy[1].slice(0, 3).toLowerCase());
    if (mo >= 0) return valid(Number(mdy[3]), mo + 1, Number(mdy[2]));
  }
  const dmy = /\b(\d{1,2})[\s-]([A-Za-z]{3,9})[\s-,]+(\d{2,4})\b/.exec(line);
  if (dmy) {
    const mo = MONTHS.indexOf(dmy[2].slice(0, 3).toLowerCase());
    if (mo >= 0) return valid(fullYear(Number(dmy[3])), mo + 1, Number(dmy[1]));
  }
  return undefined;
}

const COLLECTED = /\b(collected|collection|collect\s*date|drawn|date\s*of\s*service|specimen\s*date|service\s*date)\b/i;
const NOT_COLLECTION = /\b(dob|birth|born)\b/i;

function detectDate(lines: string[]): Date | undefined {
  for (let i = 0; i < lines.length; i++) {
    if (!COLLECTED.test(lines[i]) || NOT_COLLECTION.test(lines[i])) continue;
    const d = findDate(lines[i]) ?? (lines[i + 1] ? findDate(lines[i + 1]) : undefined);
    if (d) return d;
  }
  for (const l of lines) {
    if (NOT_COLLECTION.test(l)) continue;
    const d = findDate(l);
    if (d) return d;
  }
  return undefined;
}

/** Turn report text into candidate rows plus the collection date, if one is printed. */
export function parseLabText(text: string, now: Date = new Date()): ParsedLabReport {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l !== '');
  const rows: ParsedLabRow[] = [];
  const seen = new Set<string>();
  const push = (r: Omit<ParsedLabRow, 'id'> | undefined) => {
    if (!r) return;
    const key = `${foldName(r.name)}|${r.comparator ?? ''}${r.value}|${r.unit.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    rows.push({ ...r, id: `row${rows.length}` });
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const parsed = parseLine(line);
    if (parsed) {
      push(parsed);
      continue;
    }
    const next = lines[i + 1];
    if (next === undefined || !nameOk(line.replace(/[:.\s]+$/, '')) || findDate(line) !== undefined || !startsWithValue(next)) continue;
    const joined = parseLine(`${line.replace(/[:.\s]+$/, '')} ${next}`);
    if (!joined) continue;
    push({ ...joined, line: `${line} ${next}` });
    i++;
  }
  const found = detectDate(lines);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  if (!found) return { rows, date: today, dateFound: false, dateClamped: false };
  if (found.getTime() > now.getTime()) return { rows, date: today, dateFound: true, dateClamped: true };
  return { rows, date: found, dateFound: true, dateClamped: false };
}
