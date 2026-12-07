import type { ParsedLabReport, ParsedLabRow, SkipReason, SkippedLine } from '@/features/labs/types/lab-import';
import { foldName, normalizeUnit } from '@/features/labs/utils/lab-import/normalize';

/**
 * Reads pasted or extracted lab report text into candidate rows. It finds "name value [flag] [range] [unit]"
 * rows on one line and the stacked layout patient portals print (name, then value, range and unit on their
 * own lines). Everything it returns is shown for review and nothing is saved from here.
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
const LABEL = /^(normal\s+ranges?|expected\s+ranges?|reference\s+ranges?|reference\s+intervals?|ref\.?\s+ranges?|standard\s+ranges?|normal\s+values?|your\s+value|value|result|units?|flags?|range|component)\b\s*:?\s*(.*)$/i;
const HEADING = /\bpanel\b|\bprofile\b|\(comp\)|complete\s+blood\s+count|with\s+differential|w\/?\s*diff\b|\bauto\s+diff\b|^cbc\b|^cmp\b|^bmp\b|^lipids?\b$/i;
const LEGEND_TRIGGER = /\b(atp\s*-?\s*iii|ncep|martin[-\s]?hopkins|kdigo|ada\s+criteria|correlation\s+(of|between)|for\s+reference\s+only|risk\s+categor|interpretive\s+(data|table)|eag\s*\(mg\/dl\)|hba1c\s*\(%\)|a1c\s*\(%\))/i;
const KDIGO_STAGE = /^g[1-5][ab]?\b/i;
const CATEGORY_WORDS = new Set([
  'optimal', 'near', 'or', 'and', 'to', 'above', 'below', 'desirable', 'borderline', 'high', 'very', 'low', 'normal', 'prediabetes',
  'prediabetic', 'diabetes', 'diabetic', 'risk', 'increased', 'decreased', 'ideal', 'acceptable', 'elevated', 'deficient', 'deficiency',
  'insufficient', 'insufficiency', 'sufficient', 'toxic', 'toxicity', 'average', 'moderate', 'moderately', 'mild', 'mildly', 'severe',
  'severely', 'reduced', 'kidney', 'failure', 'ckd', 'stage', 'goal', 'target', 'therapeutic', 'possible', 'excellent', 'good', 'fair', 'poor',
]);

const NUMBER = /^\d[\d,]*(?:\.\d+)?$|^\.\d+$/;
const UNIT_WORDS = new Set(['%', 'fl', 'pg', 'ratio', 'sec', 'seconds', 'mm/hr', 'units', 'iu', 'index', 'mg/dl', 'g/dl']);
const MAX_LOOKAHEAD = 4;
const MAX_LEGEND_LINES = 25;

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

function flagOf(tok: string): ParsedLabRow['flag'] {
  return FLAG_WORDS[tok.replace(/^\((.*)\)$/, '$1').toLowerCase()];
}

function isFlag(tok: string): boolean {
  return flagOf(tok) !== undefined;
}

function isUnit(tok: string): boolean {
  const t = tok.trim();
  if (t === '' || t.length > 20) return false;
  if (UNIT_WORDS.has(t.toLowerCase())) return true;
  if (normalizeUnit(t) !== t) return true;
  return /[a-zA-Zµμ]/.test(t) && /\//.test(t) && !/^\d+\/\d+\/\d+$/.test(t);
}

/**
 * Split a number glued to its unit or flag ("176mg/dL", "3.03ratio", "110High"). Scientific unit
 * spellings ("10^3/uL", "x10E3/uL") and names that start with digits ("25-Hydroxy", "25OH") stay whole.
 */
export function splitGlued(tokens: string[]): string[] {
  const out: string[] = [];
  tokens.forEach((tok, i) => {
    const m = /^((?:<=|>=|<|>|≤|≥)?\d[\d,]*(?:\.\d+)?)([a-zA-Zµμ%].*)$/.exec(tok);
    if (!m || /^\d+[eE]\d/.test(tok) || (i > 0 && isUnit(tok) && !/^\d/.test(tok))) {
      out.push(tok);
      return;
    }
    const suffix = m[2];
    const unit = isUnit(suffix);
    const longFlag = isFlag(suffix) && suffix.length >= 3;
    const flag = isFlag(suffix);
    if (unit || longFlag || (i > 0 && flag)) {
      out.push(m[1], suffix);
      return;
    }
    out.push(tok);
  });
  return out;
}

function tokenize(line: string): string[] {
  return splitGlued(line.split(/\s+/).filter((t) => t !== ''));
}

const RANGE_RE = /(?:(?:<=|>=|<|>|≤|≥)\s*\d[\d.,]*)|(?:\d[\d.,]*\s*(?:-|–|—|to)\s*\d[\d.,]*)/i;
const TWO_SIDED = /^\(?\s*\d[\d.,]*\s*(?:-|–|—|to)\s*\d[\d.,]*\s*\)?$/i;
const ONE_SIDED = /^\(?\s*(?:<=|>=|<|>|≤|≥)\s*\d[\d.,]*\s*\)?$/;

function splitRest(rest: string): { range: string; unit: string; flag?: ParsedLabRow['flag']; leftover: number } {
  let s = ` ${rest} `;
  let range = '';
  const m = RANGE_RE.exec(s);
  if (m) {
    range = m[0].trim();
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
  }
  let unit = '';
  let flag: ParsedLabRow['flag'];
  let leftover = 0;
  for (const raw of s.split(/\s+/).filter((x) => x !== '')) {
    const tok = raw.replace(/^[()[\]]+$/, '');
    if (tok === '') continue;
    if (flag === undefined && isFlag(tok)) {
      flag = flagOf(tok);
      continue;
    }
    if (unit === '' && isUnit(tok)) {
      unit = tok;
      continue;
    }
    leftover++;
  }
  return { range, unit: normalizeUnit(unit), flag, leftover };
}

/** "Optimal <100", "Borderline high 130-159", "Desirable range <200 mg/dL for …": a reference table line, not a result. */
function isCategoryLine(line: string): boolean {
  const toks = line.toLowerCase().replace(/[:,]/g, ' ').split(/\s+/).filter((t) => t !== '');
  let i = 0;
  while (i < toks.length && CATEGORY_WORDS.has(toks[i])) i++;
  if (i === 0) return false;
  if (i < toks.length && (toks[i] === 'range' || toks[i] === 'ranges' || toks[i] === 'value' || toks[i] === 'values')) i++;
  if (i === toks.length) return true;
  return /^(<=|>=|<|>|≤|≥|=|\d)/.test(toks[i]);
}

function nameOk(name: string): boolean {
  if (name.length < 2 || name.length > 60) return false;
  if (!/[a-zA-Z]{2,}/.test(name) && !/^[a-zA-Z]\d/.test(name)) return false;
  if (SKIP.test(name) || HEADER.test(name)) return false;
  if (LABEL.test(name) && LABEL.exec(name)?.[2] === '') return false;
  if (isFlag(name) || isCategoryLine(name)) return false;
  return true;
}

type Row = Omit<ParsedLabRow, 'id'>;

function parseLine(line: string): (Row & { leftover: number }) | undefined {
  const toks = tokenize(line);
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
      flag = flagOf(restToks[0]);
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
      leftover: rest.leftover,
    };
  }
  return undefined;
}

interface StrictValue {
  v: ValueToken;
  unit: string;
  range: string;
  flag?: ParsedLabRow['flag'];
}

/** A line that is only a value, optionally followed by a flag, a unit and one range. */
function strictValue(line: string): StrictValue | undefined {
  const toks = tokenize(line);
  const r = toks[0] === undefined ? undefined : readValue(toks[0], toks[1]);
  if (!r) return undefined;
  const rest = splitRest(toks.slice(r.used).join(' '));
  if (rest.leftover > 0) return undefined;
  return { v: r.v, unit: rest.unit, range: rest.range, flag: r.v.flag ?? rest.flag };
}

function unitOnly(line: string): string | undefined {
  const toks = line.split(/\s+/).filter((t) => t !== '');
  if (toks.length === 0 || toks.length > 2) return undefined;
  const joined = toks.join('');
  return isUnit(joined) ? normalizeUnit(joined) : undefined;
}

function flagOnly(line: string): ParsedLabRow['flag'] {
  if (/\s/.test(line.trim())) return undefined;
  return flagOf(line.trim());
}

/** A line holding only a range, with an optional unit after it. */
function rangeOnly(line: string): { range: string; oneSided: boolean; unit: string } | undefined {
  const m = RANGE_RE.exec(line);
  if (!m) return undefined;
  const range = m[0].trim();
  const rest = splitRest(line.slice(0, m.index) + ' ' + line.slice(m.index + m[0].length));
  if (rest.leftover > 0 || rest.flag !== undefined) return undefined;
  const bare = line.slice(m.index, m.index + m[0].length).trim();
  if (!TWO_SIDED.test(bare) && !ONE_SIDED.test(bare)) return undefined;
  return { range, oneSided: ONE_SIDED.test(bare), unit: rest.unit };
}

function boundsOf(range: string): number[] {
  return (range.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => parseLocaleNumber(n)).filter((n): n is number => n !== undefined);
}

function bareNumber(line: string): number | undefined {
  const t = line.trim();
  if (!NUMBER.test(t)) return undefined;
  return parseLocaleNumber(t);
}

function isGrid(line: string): boolean {
  const toks = line.split(/\s+/).filter((t) => t !== '');
  if (toks.length === 0) return false;
  return toks.every((t) => /^[<>≤≥=]*\d[\d.,]*(?:[-–—]\d[\d.,]*)?%?$|^[-–—]$|^to$/i.test(t));
}

function startsWithValue(line: string): boolean {
  const toks = tokenize(line);
  return toks.length > 0 && readValue(toks[0], toks[1]) !== undefined;
}

function hasValueToken(line: string): boolean {
  const toks = tokenize(line);
  return toks.some((t, i) => readValue(t, toks[i + 1]) !== undefined);
}

const LAB_NAMES: [RegExp, string][] = [
  [/\bsonora\s+quest\b/i, 'Sonora Quest Laboratories'],
  [/\bquest\s+diagnostics\b/i, 'Quest Diagnostics'],
  [/\blabcorp\b|\blaboratory\s+corporation\s+of\s+america\b/i, 'Labcorp'],
  [/\bcarilion\b/i, 'Carilion Clinic'],
  [/\bcentra\s?care\b/i, 'CentraCare'],
  [/\bprivia\b/i, 'Privia Health'],
  [/\bmayo\s+clinic\b/i, 'Mayo Clinic Laboratories'],
  [/\bbio-?reference\b/i, 'BioReference'],
  [/\barup\s+laboratories\b/i, 'ARUP Laboratories'],
  [/\ballina\b/i, 'Allina Health'],
  [/\bessentia\b/i, 'Essentia Health'],
  [/\bsanford\s+health\b/i, 'Sanford Health'],
  [/\bhealthpartners\b/i, 'HealthPartners'],
  [/\bm\s+health\s+fairview\b|\bfairview\b/i, 'M Health Fairview'],
];

export function detectLabName(text: string): string | undefined {
  for (const [re, name] of LAB_NAMES) {
    if (re.test(text)) return name;
  }
  return undefined;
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

interface Block {
  name: string;
  lines: string[];
  value?: ValueToken;
  range: string;
  unit: string;
  flag?: ParsedLabRow['flag'];
}

export interface ParseOptions {
  /** Whether a printed name is a known test; used to leave a reference table as soon as real results resume. */
  known?: (name: string) => boolean;
}

/** Turn report text into candidate rows plus the collection date, if one is printed. */
export function parseLabText(text: string, now: Date = new Date(), options: ParseOptions = {}): ParsedLabReport {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l !== '');
  const rows: ParsedLabRow[] = [];
  const skipped: SkippedLine[] = [];
  const seen = new Set<string>();
  let lastRow: ParsedLabRow | undefined;
  let lastRowLine = -1;
  let block: Block | undefined;
  let legend = 0;

  const skip = (line: string, reason: SkipReason) => {
    if (skipped.length < 200) skipped.push({ line, reason });
  };
  const push = (r: Row) => {
    const key = `${foldName(r.name)}|${r.comparator ?? ''}${r.value}|${r.unit.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    const row: ParsedLabRow = { ...r, id: `row${rows.length}` };
    rows.push(row);
    lastRow = row;
  };
  const closeBlock = () => {
    const b = block;
    block = undefined;
    if (!b?.value) return;
    push({
      name: b.name,
      value: b.value.value,
      valueText: b.value.text,
      comparator: b.value.comparator,
      flag: b.flag ?? b.value.flag,
      unit: b.unit,
      rangeText: b.range,
      line: b.lines.join(' · '),
    });
  };
  /** A name line opens a block only when a value line follows within a few lines, past labels, units, flags and ranges. */
  const valueAhead = (from: number): boolean => {
    for (let j = from; j < Math.min(lines.length, from + MAX_LOOKAHEAD); j++) {
      const l = lines[j];
      if (strictValue(l)) return true;
      const label = LABEL.exec(l);
      if (label) {
        if (label[2] !== '' && strictValue(label[2]) && !rangeOnly(label[2])) return true;
        continue;
      }
      if (unitOnly(l) !== undefined || flagOnly(l) !== undefined) continue;
      const r = rangeOnly(l);
      if (r && !r.oneSided) continue;
      return false;
    }
    return false;
  };
  const attachRange = (range: string, unit: string): boolean => {
    if (block) {
      if (block.range === '') block.range = range;
      if (block.unit === '' && unit !== '') block.unit = unit;
      return true;
    }
    if (!lastRow || lastRow.rangeText !== '') return false;
    lastRow.rangeText = range;
    if (lastRow.unit === '' && unit !== '') lastRow.unit = unit;
    return true;
  };
  /** Feed one line to the open block. Returns false when the line belongs to something else. */
  const absorb = (line: string): boolean => {
    const b = block;
    if (!b) return false;
    const label = LABEL.exec(line);
    if (label) {
      const rest = label[2];
      b.lines.push(line);
      if (rest === '') return true;
      const r = rangeOnly(rest);
      if (r && (b.value || !r.oneSided)) {
        attachRange(r.range, r.unit);
        return true;
      }
      const sv = strictValue(rest);
      if (sv && !b.value) {
        b.value = sv.v;
        if (sv.range !== '') b.range = sv.range;
        if (sv.unit !== '') b.unit = sv.unit;
        b.flag = sv.flag ?? b.flag;
        return true;
      }
      const u = unitOnly(rest);
      if (u !== undefined && b.unit === '') b.unit = u;
      const f = flagOnly(rest);
      if (f !== undefined) b.flag = f;
      return true;
    }
    const r = rangeOnly(line);
    if (r && (b.value || !r.oneSided)) {
      if (b.range === '') b.range = r.range;
      if (b.unit === '' && r.unit !== '') b.unit = r.unit;
      b.lines.push(line);
      return true;
    }
    const n = bareNumber(line);
    if (b.value && n !== undefined) {
      if (!boundsOf(b.range).includes(n)) return false;
      skip(line, 'echo');
      return true;
    }
    if (!b.value) {
      const sv = strictValue(line);
      if (sv) {
        b.value = sv.v;
        if (sv.range !== '') b.range = sv.range;
        if (sv.unit !== '') b.unit = sv.unit;
        b.flag = sv.flag ?? b.flag;
        b.lines.push(line);
        return true;
      }
    }
    const u = unitOnly(line);
    if (u !== undefined) {
      if (b.unit === '') b.unit = u;
      b.lines.push(line);
      return true;
    }
    const f = flagOnly(line);
    if (f !== undefined) {
      b.flag = f;
      b.lines.push(line);
      return true;
    }
    if (b.value && /^(normal|within\s+range|in\s+range|not\s+flagged)$/i.test(line)) return true;
    return false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (absorb(line)) continue;
    closeBlock();

    const row = parseLine(line);
    if (legend > 0) {
      const resumes = row !== undefined && (options.known ? options.known(row.name) : row.leftover === 0 || (row.unit !== '' && row.rangeText !== ''));
      const stacked = !row && !hasValueToken(line) && nameOk(line.replace(/[:.\s]+$/, '')) && valueAhead(i + 1) && (options.known?.(line) ?? true);
      if (!resumes && !stacked) {
        skip(line, 'legend');
        legend = legend >= MAX_LEGEND_LINES ? 0 : legend + 1;
        continue;
      }
      legend = 0;
    }

    const label = LABEL.exec(line);
    if (label) {
      const rest = label[2];
      const next = lines[i + 1];
      const r = rest !== '' ? rangeOnly(rest) : next !== undefined ? rangeOnly(next) : undefined;
      if (r && attachRange(r.range, r.unit)) {
        if (rest === '') i++;
        continue;
      }
      if (rest !== '' && !HEADER.test(line)) skip(line, 'label');
      continue;
    }
    if (HEADER.test(line)) continue;
    if (KDIGO_STAGE.test(line) || isCategoryLine(line)) {
      skip(line, 'legend');
      continue;
    }
    if (!row && LEGEND_TRIGGER.test(line)) {
      skip(line, 'legend');
      legend = 1;
      continue;
    }
    if (row && row.leftover >= 2 && row.unit === '' && row.rangeText === '' && !options.known?.(row.name)) {
      skip(line, 'unreadable');
      continue;
    }
    if (row) {
      const { leftover: _leftover, ...clean } = row;
      push(clean);
      lastRowLine = i;
      continue;
    }
    const n = bareNumber(line);
    if (n !== undefined && lastRow && boundsOf(lastRow.rangeText).includes(n)) {
      skip(line, 'echo');
      continue;
    }
    const r = rangeOnly(line);
    if (r && lastRow && lastRowLine === i - 1 && lastRow.rangeText === '') {
      lastRow.rangeText = r.range;
      if (lastRow.unit === '' && r.unit !== '') lastRow.unit = r.unit;
      continue;
    }
    if (isGrid(line)) {
      skip(line, 'grid');
      continue;
    }
    const name = line.replace(/[:.\s]+$/, '');
    if (nameOk(name) && findDate(line) === undefined && !hasValueToken(line) && valueAhead(i + 1)) {
      block = { name, lines: [line], range: '', unit: '' };
      continue;
    }
    if (HEADING.test(line) && !hasValueToken(line)) {
      skip(line, 'heading');
      continue;
    }
    if (/\d/.test(line) && /[a-zA-Z]{2,}/.test(line) && !SKIP.test(line) && findDate(line) === undefined && startsWithValue(line) === false && nameOk(tokenize(line)[0] ?? '')) {
      skip(line, 'unreadable');
    }
  }
  closeBlock();

  const labName = detectLabName(lines.slice(0, 60).join('\n')) ?? detectLabName(lines.join('\n'));
  const found = detectDate(lines);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const base = { rows, skipped, labName };
  if (!found) return { ...base, date: today, dateFound: false, dateClamped: false };
  if (found.getTime() > now.getTime()) return { ...base, date: today, dateFound: true, dateClamped: true };
  return { ...base, date: found, dateFound: true, dateClamped: false };
}
