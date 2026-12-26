import type { ColumnKind, ParseColumn, ParsedRow, ParseResult, ParseTarget, ServingParse, UnmatchedLine } from '@/features/nutrition/types/parse';
import {
  type AliasIndex,
  findLabels,
  fuzzyLabel,
  IGNORE_PATTERNS,
  isHeading,
  type LabelHit,
  type Special,
  symbolAtStart,
} from '@/features/nutrition/utils/parse/aliases';
import { type CleanLine, cleanLine, normalizeText, splitSegments } from '@/features/nutrition/utils/parse/normalize';
import { mergeServing, parseServingLine, servingFromHeader, servingFromParen } from '@/features/nutrition/utils/parse/serving';
import {
  canonUnit,
  FDA_DV,
  FOLIC_ACID_TO_DFE,
  type PrintedUnit,
  roundAmount,
  SODIUM_MG_PER_G_SALT,
  toCatalogUnit,
  VITAMIN_A_FORMS,
  VITAMIN_E_FORMS,
} from '@/features/nutrition/utils/parse/units';
import { PRINTED_UNIT_SRC } from '@/lib/text-equivalents';

interface Amount {
  value: number;
  unit?: PrintedUnit;
  start: number;
  end: number;
  /** Printed as another reading of the amount before it ("50 mcg (2,000 IU)", "1580 kJ / 378 kcal"). */
  alt: boolean;
  /** "<1 g", "~450", a range read at its midpoint. */
  qualifier?: 'less' | 'about' | 'range';
}

interface Draft {
  key: string;
  special?: Special;
  inferred: boolean;
  /** Column id → candidate readings of the amount in that column. */
  cols: Record<string, Amount[]>;
  pcts: number[];
  parenUnits: PrintedUnit[];
  seg: string;
}

interface Ctx {
  index: AliasIndex;
  columns: ParseColumn[];
}

const UNIT_SRC = PRINTED_UNIT_SRC;
const AMOUNT_RE = new RegExp(
  `(?:(<|≤|less than)|(~|≈|about|approx\\.?|approximately|ca\\.))?\\s*(\\d+(?:\\.\\d+)?|\\.\\d+)(?:\\s*(?:-|to)\\s*(\\d+(?:\\.\\d+)?))?\\s*(${UNIT_SRC})?(?![a-zµ])`,
  'gi',
);
const PAREN_UNITS_RE = /\(\s*((?:kcal|kj|g|mg|mcg|µg|ug|iu|ml)(?:\s*\/\s*(?:kcal|kj|g|mg|mcg|µg|ug|iu|ml))*)\s*\)/i;
const LETTER = /[A-Za-zÀ-ÿ]/;

const blank = (s: string, start: number, end: number) => s.slice(0, start) + ' '.repeat(end - start) + s.slice(end);
const within = (pos: number, spans: { start: number; end: number }[]) => spans.some((s) => pos >= s.start && pos < s.end);

/** Every amount in a piece of text, skipping digits that belong to a label ("B12", "Omega-3"). */
function findAmounts(text: string, labelSpans: { start: number; end: number }[]): Amount[] {
  const out: Amount[] = [];
  for (const m of text.matchAll(AMOUNT_RE)) {
    const numStart = (m.index ?? 0) + m[0].search(/[\d.]/);
    if (within(numStart, labelSpans)) continue;
    const prev = text[numStart - 1];
    if (prev !== undefined && LETTER.test(prev)) continue;
    if (prev === '-' && LETTER.test(text[numStart - 2] ?? '')) continue;
    const a = Number(m[3]);
    const b = m[4] !== undefined ? Number(m[4]) : undefined;
    const value = b !== undefined ? (a + b) / 2 : a;
    if (!Number.isFinite(value)) continue;
    const end = (m.index ?? 0) + m[0].length;
    const before = out[out.length - 1];
    const between = before ? text.slice(before.end, numStart) : '';
    const alt = before !== undefined && /^\s*(?:\/|\(\s*(?:[a-z]+\s+)*?)\s*(?:<|~|≈|about|approx\.?)?\s*$/i.test(between);
    const qualifier = m[1] ? 'less' : b !== undefined ? 'range' : m[2] ? 'about' : undefined;
    out.push({ value, unit: m[5] ? canonUnit(m[5]) : undefined, start: numStart, end, alt, qualifier });
  }
  return out;
}

/** Labels in a segment, after parentheses that only name a form or a unit are blanked out. */
function readLabels(segRaw: string, index: AliasIndex) {
  let seg = segRaw;
  const parenUnits: PrintedUnit[] = [];
  const pu = seg.match(PAREN_UNITS_RE);
  if (pu && pu.index !== undefined) {
    for (const u of pu[1].split('/')) {
      const c = canonUnit(u);
      if (c) parenUnits.push(c);
    }
    seg = blank(seg, pu.index, pu.index + pu[0].length);
  }
  const sym = symbolAtStart(seg, index);
  const outer = (all: LabelHit[], parens: { start: number; end: number }[]) => all.filter((h) => !within(h.start, parens));
  const parens = [...seg.matchAll(/\([^()]*\)/g)].map((m) => ({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length }));
  const extras: string[] = [];
  const firstLabels = findLabels(seg, index).filter((h) => !sym || h.start >= sym.end);
  const outerKeys = new Set([...(sym ? [sym.key] : []), ...outer(firstLabels, parens).map((h) => h.key)]);
  for (const p of parens) {
    const inner = firstLabels.filter((h) => h.start >= p.start && h.start < p.end);
    if (inner.length === 0) continue;
    const amounts = findAmounts(seg.slice(p.start, p.end), inner.map((h) => ({ start: h.start - p.start, end: h.end - p.start })));
    if (amounts.length > 0 && inner.some((h) => !outerKeys.has(h.key))) extras.push(seg.slice(p.start + 1, p.end - 1));
    seg = blank(seg, p.start, p.end);
  }
  const labels: LabelHit[] = [...(sym ? [sym] : []), ...findLabels(seg, index).filter((h) => !sym || h.start >= sym.end)];
  if (labels.length === 0) {
    const firstDigit = seg.search(/\d/);
    const head = firstDigit > 0 ? seg.slice(0, firstDigit) : '';
    const fuzzy = head.trim() === '' ? undefined : fuzzyLabel(head, index);
    if (fuzzy) labels.push({ ...fuzzy, start: 0, end: Math.max(fuzzy.end, head.trimEnd().length) });
  }
  // "Fat / Lipides 8 g", "Calories / Calories 110": one label printed in two languages.
  const collapsed: LabelHit[] = [];
  for (const h of labels) {
    const last = collapsed[collapsed.length - 1];
    if (last && /^[\s/,-]*$/.test(seg.slice(last.end, h.start))) {
      last.end = h.end;
      continue;
    }
    collapsed.push({ ...h });
  }
  return { seg, labels: collapsed, parenUnits, extras };
}

const isEnergy = (u?: PrintedUnit) => u === 'kcal' || u === 'kJ';

/** Groups a label's amounts into slots: one per column, alternates kept together. */
function slotsOf(key: string, amounts: Amount[]): Amount[][] {
  const slots: Amount[][] = [];
  for (const a of amounts) {
    const last = slots[slots.length - 1];
    const lastA = last?.[last.length - 1];
    const energyPair = key === 'calories' && lastA !== undefined && last.length === 1 && isEnergy(a.unit) && isEnergy(lastA.unit) && a.unit !== lastA.unit;
    if (last && (a.alt || energyPair)) {
      last.push(a);
      continue;
    }
    slots.push([a]);
  }
  return slots;
}

function valueColumns(columns: ParseColumn[]): ParseColumn[] {
  const list = columns.filter((c) => c.kind !== 'dv');
  return list.length > 0 ? list : [{ id: 'serving', kind: 'serving', label: 'Per serving' }];
}

function draftsFromSegment(segRaw: string, ctx: Ctx): { drafts: Draft[]; extras: string[]; loose: Amount[]; serving?: ServingParse } {
  const { seg, labels, parenUnits, extras } = readLabels(segRaw, ctx.index);
  const allAmounts = findAmounts(seg, labels);
  if (labels.length === 0) return { drafts: [], extras, loose: allAmounts };
  const firstLabel = labels[0].start;
  const parens = [...seg.matchAll(/\([^()]*\)/g)].map((m) => ({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length }));
  // "Yogurt (150g): 120 calories": a weight in the name's parentheses is serving info, not the nutrient value.
  const amounts = allAmounts.filter((a) => !(a.start < firstLabel && within(a.start, parens)));
  const serving = parens.some((p) => p.start < firstLabel) ? servingFromParen(segRaw) : undefined;
  const labelFirst = amounts.length === 0 || firstLabel < amounts[0].start;
  const groups: Amount[][] = labels.map(() => []);
  for (const a of amounts) {
    if (labelFirst) {
      let j = 0;
      while (j + 1 < labels.length && labels[j + 1].start < a.start) j++;
      groups[j].push(a);
      continue;
    }
    const j = labels.findIndex((l) => l.start > a.start);
    groups[j === -1 ? labels.length - 1 : j].push(a);
  }
  const cols = valueColumns(ctx.columns);
  const drafts = labels.map((l, i) => {
    const list = groups[i];
    const pcts = list.filter((a) => a.unit === '%').map((a) => a.value);
    const slots = slotsOf(l.key, list.filter((a) => a.unit !== '%'));
    const byCol: Record<string, Amount[]> = {};
    slots.forEach((s, k) => {
      const col = cols[k];
      if (col) byCol[col.id] = s;
    });
    return { key: l.key, special: l.special, inferred: l.inferred, cols: byCol, pcts, parenUnits, seg: segRaw };
  });
  return { drafts, extras, loose: [], serving };
}

/** A | or tab table row: amounts come from the cells under each header column. */
function draftFromCells(cl: CleanLine, ctx: Ctx): Draft[] | undefined {
  const located = ctx.columns.filter((c) => c.cell !== undefined);
  if (located.length === 0 || cl.cells.length < 2) return undefined;
  const { labels, parenUnits } = readLabels(cl.cells[0], ctx.index);
  if (labels.length === 0) return undefined;
  const l = labels[0];
  const cols: Record<string, Amount[]> = {};
  const pcts: number[] = [];
  for (const c of located) {
    const cell = cl.cells[c.cell ?? -1];
    if (cell === undefined || cell === '') continue;
    const amounts = findAmounts(cell, []);
    if (c.kind === 'dv') {
      for (const a of amounts) pcts.push(a.value);
      continue;
    }
    const nonPct = amounts.filter((a) => a.unit !== '%');
    for (const a of amounts) if (a.unit === '%') pcts.push(a.value);
    if (nonPct.length > 0) cols[c.id] = slotsOf(l.key, nonPct)[0];
  }
  return [{ key: l.key, special: l.special, inferred: l.inferred, cols, pcts, parenUnits, seg: cl.text }];
}

let rowCounter = 0;
const nextID = (p: string) => `${p}${++rowCounter}`;

function score(key: string, a: Amount): number {
  if (key === 'calories') return a.unit === 'kcal' ? 3 : a.unit === undefined ? 2 : a.unit === 'kJ' ? 1 : 0;
  if (a.unit === 'IU') return key === 'vitamin_d' ? 2 : 1;
  return a.unit === undefined ? 2 : 3;
}

const fmt = (v: number, u?: string) => `${roundAmount(v)}${u === undefined ? '' : u === '%' ? '%' : ` ${u}`}`;

interface Built {
  row?: ParsedRow;
  net?: number;
  fromKJ?: boolean;
  salt?: boolean;
}

function buildRow(d: Draft, line: string, target: ParseTarget): Built {
  const row: ParsedRow = {
    id: nextID('r'),
    key: target.key,
    kind: target.kind,
    label: target.label,
    unit: target.unit,
    values: {},
    badges: d.inferred ? ['inferred'] : [],
    notes: [],
    line,
  };
  const badge = (b: ParsedRow['badges'][number]) => {
    if (!row.badges.includes(b)) row.badges.push(b);
  };
  const ivForms = target.key === 'vitamin_a' ? VITAMIN_A_FORMS : target.key === 'vitamin_e' ? VITAMIN_E_FORMS : undefined;
  let allKJ = true;
  let any = false;
  for (const [col, cands] of Object.entries(d.cols)) {
    const resolved = cands.map((a, i) => ({ ...a, unit: a.unit ?? d.parenUnits[i] ?? d.parenUnits[0] }));
    const best = [...resolved].sort((x, y) => score(target.key, y) - score(target.key, x))[0];
    if (!best) continue;
    if (best.qualifier === 'less') row.notes.push(`Printed as less than ${fmt(best.value, best.unit)}`);
    if (best.qualifier === 'range') row.notes.push('Printed as a range; the midpoint is used');
    if (best.qualifier === 'range') badge('inferred');
    if (d.special === 'net') return { net: toCatalogUnit(best.value, best.unit ?? 'g', 'g', 'carbs')?.value ?? best.value };
    if (best.unit === 'IU' && ivForms) {
      row.rawIU = { ...(row.rawIU ?? {}), [col]: best.value };
      row.forms = ivForms;
      row.suggestedForm = suggestForm(target.key, d.seg);
      const f = ivForms.find((o) => o.id === row.suggestedForm) ?? ivForms[0];
      row.values[col] = best.value * f.factor;
      badge('ambiguous');
      any = true;
      allKJ = false;
      continue;
    }
    if (d.special === 'salt') {
      const g = toCatalogUnit(best.value, best.unit ?? 'g', 'g', 'salt');
      if (!g) continue;
      row.values[col] = g.value * SODIUM_MG_PER_G_SALT;
      row.notes.push(`From salt ${fmt(best.value, best.unit ?? 'g')} × 393.4`);
      badge('converted');
      any = true;
      allKJ = false;
      continue;
    }
    const unit = best.unit ?? (target.key === 'calories' ? 'kcal' : undefined);
    if (unit === undefined) badge('inferred');
    const conv = toCatalogUnit(best.value, unit ?? (target.unit as PrintedUnit), target.unit, target.key);
    if (!conv) {
      row.notes.push(`${fmt(best.value, best.unit)} can't be read as ${target.unit}`);
      continue;
    }
    let value = conv.value;
    if (conv.converted) {
      badge('converted');
      row.notes.push(`Printed ${fmt(best.value, unit)}`);
    }
    if (d.special === 'folic' && !/\bdfe\b/i.test(d.seg)) {
      value *= FOLIC_ACID_TO_DFE;
      badge('converted');
      row.notes.push('Folic acid × 1.7 = µg DFE');
    }
    if (best.unit !== 'kJ') allKJ = false;
    row.values[col] = value;
    any = true;
  }
  const pct = d.pcts[0];
  if (pct !== undefined) row.dv = pct;
  if (!any && pct !== undefined) {
    const ref = FDA_DV[target.key];
    if (ref !== undefined) row.dvAmount = (ref * pct) / 100;
    badge('dvOnly');
    row.notes.push('%DV only — not recorded');
    return { row };
  }
  if (!any) return {};
  return { row, fromKJ: target.key === 'calories' && allKJ, salt: d.special === 'salt' };
}

function suggestForm(key: string, text: string): string | undefined {
  const t = text.toLowerCase();
  if (key === 'vitamin_a') {
    if (/retin|palmitate|acetate/.test(t)) return 'retinol';
    if (/beta[- ]?carotene|β-carotene/.test(t)) return /supplement|softgel|capsule|tablet/.test(t) ? 'bc_supp' : 'bc_food';
    return undefined;
  }
  if (/\bdl[- ]alpha|all-rac|synthetic/.test(t)) return 'synthetic';
  if (/\bd[- ]alpha|rrr-|natural/.test(t)) return 'natural';
  return undefined;
}

function classifyColumn(piece: string): { kind: ColumnKind; label: string; grams?: number; ml?: number } | undefined {
  const p = piece.replace(/[*†:]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (p === '' || p.length > 48) return undefined;
  if (/%|\b(?:dv|ri|nrv|vq|vnr|ar)\b|daily value|valeur quotidienne|reference intake/i.test(p)) return { kind: 'dv', label: '%DV' };
  const hundred = p.match(/\b100\s*(g|ml)\b/i);
  if (hundred) {
    const ml = /ml/i.test(hundred[1]);
    return { kind: 'per100', label: ml ? 'Per 100 ml' : 'Per 100 g', grams: ml ? undefined : 100, ml: ml ? 100 : undefined };
  }
  if (/\b(?:container|package|pack|contenant|emballage|bottle|can)\b/i.test(p)) return { kind: 'container', label: 'Per container' };
  if (/\b(?:per|pour|par)\b|serving|portion|\bamount\b|^value$|^\d/i.test(p)) {
    const s = servingFromHeader(p);
    return { kind: 'serving', label: s?.label ? `Per ${s.label}` : 'Per serving', grams: s?.grams, ml: s?.ml };
  }
  return undefined;
}

function headerPieces(cl: CleanLine): { piece: string; cell?: number }[] {
  if (cl.aligned) return cl.cells.map((piece, cell) => ({ piece, cell }));
  return cl.cells.flatMap((c) => c.split(/\s+\/\s+(?=(?:%|per\b|pour\b|par\b))|\s+(?=(?:per|pour|par)\s)|\s+(?=%\s*(?:dv|ri|daily|nrv|vq|valeur))|\s*,\s*(?=(?:per|pour|par|amount|%)\b)/i)).map((piece) => ({ piece }));
}

/** A column header line, or undefined when the line holds nutrients. */
export function readHeader(cl: CleanLine, index: AliasIndex) {
  if (findLabels(cl.text, index).length > 0 || symbolAtStart(cl.text, index)) return undefined;
  // "Sodiurn 470mg 20%" is a misread nutrient row, not a header: headers carry no mass or energy amounts.
  if (/\d\s*(?:mg|mcg|µg|ug|g|kcal|kj|iu)\b/i.test(cl.text.replace(/\bper\s+\d+(?:[.,]\d+)?\s*(?:g|ml)\b|\(\s*\d+(?:[.,]\d+)?\s*(?:g|ml)\s*\)|\d+(?:[.,]\d+)?\s*(?:g|ml)\s+(?:portion|serving)/gi, ''))) return undefined;
  const found = headerPieces(cl)
    .map((p) => ({ ...p, col: classifyColumn(p.piece) }))
    .filter((p) => p.col !== undefined);
  if (found.length === 0) return undefined;
  // A bilingual header names the same column twice ("Per 1 cup / pour 1 tasse").
  const out: { kind: ColumnKind; label: string; grams?: number; ml?: number; cell?: number }[] = [];
  for (const f of found) {
    const col = f.col;
    if (!col) continue;
    const last = out[out.length - 1];
    if (last && last.kind === col.kind && f.cell === undefined) continue;
    out.push({ ...col, cell: f.cell });
  }
  const serving = found.map((f) => servingFromHeader(f.piece)).find((s) => s !== undefined);
  return { columns: out, serving };
}

function addColumns(columns: ParseColumn[], incoming: NonNullable<ReturnType<typeof readHeader>>['columns'], aligned: boolean) {
  if (aligned) {
    // A new table header replaces cell positions of the last one.
    for (const c of columns) c.cell = undefined;
  }
  for (const c of incoming) {
    const same = columns.find((x) => x.kind === c.kind && x.label === c.label);
    if (same) {
      same.cell = c.cell;
      same.grams = same.grams ?? c.grams;
      same.ml = same.ml ?? c.ml;
      continue;
    }
    const n = columns.filter((x) => x.kind === c.kind).length;
    columns.push({ id: n === 0 ? c.kind : `${c.kind}${n + 1}`, kind: c.kind, label: c.label, grams: c.grams, ml: c.ml, cell: c.cell });
  }
}

export const stripIgnored = (text: string) => IGNORE_PATTERNS.reduce((t, re) => t.replace(re, ' '), text).replace(/\s+/g, ' ').replace(/^[\s,;:/|-]+|[\s,;:/|-]+$/g, '');

const approxEqual = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.011, Math.abs(a) * 0.01);

function sameValues(a: ParsedRow, b: ParsedRow): boolean {
  const keys = new Set([...Object.keys(a.values), ...Object.keys(b.values)]);
  for (const k of keys) {
    const x = a.values[k];
    const y = b.values[k];
    if (x === undefined || y === undefined) continue;
    if (!approxEqual(x, y)) return false;
  }
  return true;
}

/** Natural sugars and the sugar alcohol total, from rows already read. Values per column. */
export function derivedRows(rows: ParsedRow[], targets: ParseTarget[]): ParsedRow[] {
  const out: ParsedRow[] = [];
  const byKey = (k: string) => rows.find((r) => r.key === k && !r.derived && !r.badges.includes('dvOnly'));
  const total = byKey('total_sugar');
  const added = byKey('added_sugar');
  const label = (k: string) => targets.find((t) => t.key === k)?.label ?? k;
  if (total && added) {
    const values: Record<string, number> = {};
    for (const [c, v] of Object.entries(total.values)) {
      const a = added.values[c];
      if (a !== undefined) values[c] = Math.max(0, v - a);
    }
    if (Object.keys(values).length > 0) {
      out.push({ id: 'derived-natural_sugar', key: 'natural_sugar', kind: 'micro', label: 'Natural sugars', unit: 'g', values, badges: ['derived'], notes: ['Total sugars minus added sugars'], line: '', derived: true });
    }
  }
  const polyols = rows.filter((r) => r.key.startsWith('polyol_') && !r.derived);
  if (polyols.length > 0 && !byKey('sugar_alcohol')) {
    const values: Record<string, number> = {};
    for (const p of polyols) for (const [c, v] of Object.entries(p.values)) values[c] = (values[c] ?? 0) + v;
    out.push({
      id: 'derived-sugar_alcohol', key: 'sugar_alcohol', kind: 'micro', label: label('sugar_alcohol'), unit: 'g', values, badges: ['derived'],
      notes: [`Sum of ${polyols.map((p) => p.label.toLowerCase()).join(', ')}`], line: '', derived: true,
    });
  }
  return out;
}

/**
 * Reads pasted nutrition text: label panels, tables, bulleted summaries and one-liners.
 * Everything runs on the device; nothing is sent anywhere.
 */
export function parseText(raw: string, index: AliasIndex): ParseResult {
  const columns: ParseColumn[] = [];
  let serving: ServingParse = {};
  const rows: ParsedRow[] = [];
  const unmatched: UnmatchedLine[] = [];
  const skipped: string[] = [];
  const notes: string[] = [];
  const kjRows = new Set<string>();
  const saltRows = new Set<string>();
  let printedNetCarbs: number | undefined;
  const target = (key: string) => index.targets.find((t) => t.key === key);
  const ctx: Ctx = { index, columns };

  const pushDrafts = (drafts: Draft[], line: string): number => {
    let n = 0;
    for (const d of drafts) {
      const t = target(d.key);
      if (!t) continue;
      const built = buildRow(d, line, t);
      if (built.net !== undefined) {
        printedNetCarbs = printedNetCarbs ?? built.net;
        n++;
        continue;
      }
      if (!built.row) continue;
      rows.push(built.row);
      if (built.fromKJ) kjRows.add(built.row.id);
      if (built.salt) saltRows.add(built.row.id);
      n++;
    }
    return n;
  };

  for (const rawLine of normalizeText(raw)) {
    const cl = cleanLine(rawLine);
    if (!cl) continue;
    const s = parseServingLine(cl.text);
    if (s) {
      serving = mergeServing(serving, s);
      continue;
    }
    const header = readHeader(cl, index);
    if (header) {
      addColumns(columns, header.columns, cl.aligned);
      serving = mergeServing(serving, header.serving);
      continue;
    }
    const text = stripIgnored(cl.text);
    if (text === '' || isHeading(text)) {
      skipped.push(cl.raw);
      continue;
    }
    const fromCells = cl.aligned ? draftFromCells(cl, ctx) : undefined;
    if (fromCells && pushDrafts(fromCells, cl.raw) > 0) continue;
    let matched = 0;
    const leftovers: string[] = [];
    const queue = splitSegments(text);
    while (queue.length > 0) {
      const seg = queue.shift() ?? '';
      const { drafts, extras, loose, serving: segServing } = draftsFromSegment(seg, ctx);
      queue.push(...extras);
      if (drafts.length > 0) {
        if (segServing) serving = mergeServing(serving, segServing);
        const n = pushDrafts(drafts, cl.raw);
        matched += n;
        if (n === 0) leftovers.push(seg);
        continue;
      }
      if (loose.length > 0 && loose.every((a) => isEnergy(a.unit) || a.unit === '%')) {
        const energy = loose.filter((a) => isEnergy(a.unit));
        if (energy.length > 0 && mergeEnergyLine(energy, rows, kjRows, columns)) {
          matched++;
          continue;
        }
        if (energy.length > 0) {
          matched += pushDrafts(draftsFromSegment(`Calories ${seg}`, ctx).drafts, cl.raw);
          continue;
        }
      }
      // "Sandwich (226g, 1 sandwich): 590 cal": a serving weight beside the energy is serving info, not a nutrient.
      if (loose.length > 0) {
        const energy = loose.filter((a) => isEnergy(a.unit));
        const parens = [...seg.matchAll(/\([^()]*\)/g)].map((m) => ({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length }));
        const rest = loose.filter((a) => !isEnergy(a.unit) && a.unit !== '%');
        const servingOnly = rest.every((a) => a.unit === 'g' || a.unit === 'ml' || a.unit === 'fl oz' || (a.unit === undefined && within(a.start, parens)));
        if (energy.length > 0 && servingOnly) {
          const paren = servingFromParen(seg);
          if (paren) serving = mergeServing(serving, paren);
          const energyText = `Calories ${energy.map((a) => `${a.value} ${a.unit ?? 'kcal'}`).join(' ')}`;
          matched += pushDrafts(draftsFromSegment(energyText, ctx).drafts, cl.raw);
          continue;
        }
      }
      leftovers.push(seg);
    }
    if (matched > 0 && leftovers.every((l) => !/\d/.test(l))) continue;
    if (matched > 0) {
      for (const l of leftovers) unmatched.push({ id: nextID('u'), line: l, hasNumber: /\d/.test(l) });
      continue;
    }
    unmatched.push({ id: nextID('u'), line: cl.raw, hasNumber: /\d/.test(text) });
  }

  // Energy printed both ways on separate rows: keep kcal, note the kJ.
  const hasKcal = rows.some((r) => r.key === 'calories' && !kjRows.has(r.id) && !r.badges.includes('dvOnly'));
  let kept = rows.filter((r) => {
    if (!hasKcal || !kjRows.has(r.id)) return true;
    notes.push(`Energy also printed in kJ (${r.line}); the kcal value is used`);
    return false;
  });
  // Salt only stands in for sodium when sodium isn't printed.
  const hasSodium = kept.some((r) => r.key === 'sodium' && !saltRows.has(r.id) && !r.badges.includes('dvOnly'));
  kept = kept.filter((r) => {
    if (!hasSodium || !saltRows.has(r.id)) return true;
    notes.push('Salt is printed too; the printed sodium is used');
    return false;
  });
  // The same metric twice: identical values merge, different ones are shown side by side.
  const merged: ParsedRow[] = [];
  for (const r of kept) {
    const earlier = merged.filter((m) => m.key === r.key);
    if (earlier.length === 0) {
      merged.push(r);
      continue;
    }
    const twin = earlier.find((m) => sameValues(m, r) && !m.badges.includes('dvOnly') && !r.badges.includes('dvOnly'));
    if (twin) {
      for (const [c, v] of Object.entries(r.values)) twin.values[c] = twin.values[c] ?? v;
      if (!twin.notes.includes('Printed more than once')) twin.notes.push('Printed more than once');
      continue;
    }
    const dvOnlyPair = earlier.find((m) => m.badges.includes('dvOnly') !== r.badges.includes('dvOnly'));
    if (dvOnlyPair && r.badges.includes('dvOnly')) continue;
    if (dvOnlyPair) {
      merged.splice(merged.indexOf(dvOnlyPair), 1, r);
      continue;
    }
    for (const m of [...earlier, r]) if (!m.badges.includes('conflict')) m.badges.push('conflict');
    merged.push(r);
  }

  const usedServing = merged.some((r) => r.values.serving !== undefined) || columns.length === 0;
  if (usedServing && !columns.some((c) => c.id === 'serving')) columns.unshift({ id: 'serving', kind: 'serving', label: 'Per serving' });
  for (const c of columns) {
    if (c.kind !== 'serving') continue;
    c.grams = c.grams ?? serving.grams;
    c.ml = c.ml ?? serving.ml;
  }
  const valueCols = columns.filter((c) => c.kind !== 'dv');
  const withData = valueCols.filter((c) => merged.some((r) => r.values[c.id] !== undefined));
  const defaultColumn = (withData.find((c) => c.kind === 'serving') ?? withData[0] ?? valueCols[0])?.id ?? 'serving';
  if (printedNetCarbs !== undefined) notes.push(`Net carbs printed as ${roundAmount(printedNetCarbs)} g; the app works them out from your net-carb rule instead`);
  const allRows = [...merged, ...derivedRows(merged, index.targets)];
  for (const c of columns) delete c.cell;
  return { rows: allRows, columns: valueCols, defaultColumn, serving, unmatched, skipped, notes, printedNetCarbs };
}

/** "378 kcal  113 kcal" on the line under an "Energy 1580 kJ  474 kJ" row. */
function mergeEnergyLine(energy: Amount[], rows: ParsedRow[], kjRows: Set<string>, columns: ParseColumn[]): boolean {
  const last = rows[rows.length - 1];
  if (!last || last.key !== 'calories') return false;
  const kcal = energy.filter((a) => a.unit === 'kcal');
  if (kcal.length === 0) return false;
  const cols = valueColumns(columns);
  kcal.forEach((a, i) => {
    const col = cols[i];
    if (col) last.values[col.id] = a.value;
  });
  if (kjRows.has(last.id)) {
    kjRows.delete(last.id);
    last.badges = last.badges.filter((b) => b !== 'converted');
    last.notes = last.notes.filter((n) => !n.startsWith('Printed')).concat('kJ printed on the line above');
  }
  return true;
}

/** "Map to…": reads an unmatched line as the metric the user picked, with an optional value/unit override. */
export function parseLineAs(
  line: string,
  key: string,
  index: AliasIndex,
  columns: ParseColumn[],
  override?: { value: number; unit?: PrintedUnit },
): ParsedRow | undefined {
  const t = index.targets.find((x) => x.key === key);
  if (!t) return undefined;
  const text = stripIgnored(fixLine(line));
  const amounts = findAmounts(text, []);
  if (amounts.length === 0 && override === undefined) return undefined;
  const cols = valueColumns(columns);
  const byCol: Record<string, Amount[]> = {};
  const chosen: Amount[] = override ? [{ value: override.value, unit: override.unit, start: 0, end: 0, alt: false }] : amounts.filter((a) => a.unit !== '%');
  slotsOf(key, chosen).forEach((s, i) => {
    const c = cols[i];
    if (c) byCol[c.id] = s;
  });
  const pcts = override ? [] : amounts.filter((a) => a.unit === '%').map((a) => a.value);
  const built = buildRow({ key, cols: byCol, pcts, parenUnits: [], seg: text, inferred: false }, line, t);
  return built.row;
}

const fixLine = (line: string) => cleanLine(line)?.text ?? line;

/** The first amount on a line, offered as the starting value when mapping it by hand. */
export function firstAmountOf(line: string): { value: number; unit?: PrintedUnit } | undefined {
  const a = findAmounts(stripIgnored(fixLine(line)), [])[0];
  return a ? { value: a.value, unit: a.unit } : undefined;
}

/** The words of a line before its first amount, as an alias to remember ("Fish oil 1000 mg" → "fish oil"). */
export function labelTextOf(line: string): string {
  const t = fixLine(line);
  const firstDigit = t.search(/\d/);
  const head = firstDigit === -1 ? t : t.slice(0, firstDigit);
  return head
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^A-Za-zÀ-ÿ0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
