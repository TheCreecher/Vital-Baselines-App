import type { OuraDay } from '@/features/wearables/types/wearables';

type Day = Omit<OuraDay, 'profileID'>;
type Hint = 'sleep' | 'readiness' | 'activity' | undefined;
type Rec = Record<string, unknown>;

const norm = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, '');

function num(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v !== 'string' || v.trim() === '') return undefined;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

/** Oura exports durations in seconds; anything 24 or under is already hours. */
function hours(v: unknown): number | undefined {
  const n = num(v);
  if (n === undefined) return undefined;
  const h = n > 24 ? n / 3600 : n;
  return Math.round(h * 100) / 100;
}

function dateOf(rec: Rec): string | undefined {
  for (const k of ['summarydate', 'day', 'date', 'bedtimestart', 'timestamp']) {
    const v = rec[k];
    if (typeof v !== 'string') continue;
    const m = v.match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
  }
  return undefined;
}

function hintOf(text: string | undefined): Hint {
  if (!text) return undefined;
  const t = text.toLowerCase();
  if (t.includes('readiness')) return 'readiness';
  if (t.includes('activity')) return 'activity';
  if (t.includes('sleep')) return 'sleep';
  return undefined;
}

function pick(rec: Rec, ...keys: string[]): unknown {
  for (const k of keys) if (rec[k] !== undefined && rec[k] !== '') return rec[k];
  return undefined;
}

function absorb(raw: Rec, hint: Hint, out: Map<string, Day>) {
  const rec: Rec = {};
  for (const [k, v] of Object.entries(raw)) rec[norm(k)] = v;
  const date = dateOf(rec);
  if (!date) return;
  const d: Day = out.get(date) ?? { date };
  const score = num(pick(rec, 'score'));
  const kind: Hint = hint ?? (rec.steps !== undefined ? 'activity' : rec.totalsleepduration !== undefined || rec.total !== undefined ? 'sleep' : undefined);

  const sleep = hours(pick(rec, 'totalsleepduration', 'totalsleeptime', 'total', 'sleepduration'));
  if (sleep !== undefined) d.sleepHours = sleep;
  const deep = hours(pick(rec, 'deepsleepduration', 'deepsleeptime', 'deep'));
  if (deep !== undefined) d.deepHours = deep;
  const rem = hours(pick(rec, 'remsleepduration', 'remsleeptime', 'rem'));
  if (rem !== undefined) d.remHours = rem;
  const light = hours(pick(rec, 'lightsleepduration', 'lightsleeptime', 'light'));
  if (light !== undefined) d.lightHours = light;
  const awake = hours(pick(rec, 'awaketime', 'awake', 'awakeduration'));
  if (awake !== undefined) d.awakeHours = awake;
  const hrv = num(pick(rec, 'averagehrv', 'avghrv', 'rmssd', 'hrv', 'averagehrvms'));
  if (hrv !== undefined) d.hrv = Math.round(hrv);
  const steps = num(pick(rec, 'steps', 'totalsteps'));
  if (steps !== undefined) d.steps = Math.round(steps);
  const cal = num(pick(rec, 'activecalories', 'calactive', 'activecal'));
  if (cal !== undefined) d.activeCalories = Math.round(cal);

  const readiness = num(pick(rec, 'readinessscore', 'readiness'));
  if (readiness !== undefined) d.readiness = Math.round(readiness);
  const sleepScore = num(pick(rec, 'sleepscore'));
  if (sleepScore !== undefined) d.sleepScore = Math.round(sleepScore);
  if (score !== undefined && kind === 'readiness') d.readiness = Math.round(score);
  if (score !== undefined && kind === 'sleep') d.sleepScore = Math.round(score);
  out.set(date, d);
}

function walkJSON(node: unknown, hint: Hint, out: Map<string, Day>) {
  if (Array.isArray(node)) {
    for (const item of node) walkJSON(item, hint, out);
    return;
  }
  if (!node || typeof node !== 'object') return;
  const rec = node as Rec;
  const arrays = Object.entries(rec).filter(([, v]) => Array.isArray(v));
  if (arrays.length > 0) {
    for (const [k, v] of arrays) walkJSON(v, hintOf(k) ?? hint, out);
    return;
  }
  absorb(rec, hint, out);
}

function splitRow(line: string, delim: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') {
      quoted = !quoted;
      continue;
    }
    if (ch === delim && !quoted) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function parseCSV(text: string, hint: Hint, out: Map<string, Day>) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) return;
  const delim = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const header = splitRow(lines[0], delim);
  for (const line of lines.slice(1)) {
    const cells = splitRow(line, delim);
    const rec: Rec = {};
    header.forEach((h, i) => {
      rec[h] = cells[i];
    });
    absorb(rec, hint, out);
  }
}

/** Reads an Oura export file (JSON from the API or the account export, or a CSV) into days. */
export function parseOuraFile(text: string, fileName: string, into: Map<string, Day> = new Map()): Map<string, Day> {
  const hint = hintOf(fileName);
  const trimmed = text.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    walkJSON(JSON.parse(trimmed), hint, into);
    return into;
  }
  parseCSV(trimmed, hint, into);
  return into;
}
