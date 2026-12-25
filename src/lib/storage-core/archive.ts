import { addDays, dayKey, startOfDay } from '../dates';
import { readJSON, writeJSON, type KV, type Persisted } from './kv';

/**
 * Rows older than the hot window move out of the live stores into one segment per kind and local
 * calendar month: `vl-arc:meals:2026-03`. 7D, 30D and 90D views read only the live stores.
 *
 * Only the three high-volume, date-ranged stores are archived: meals, log entries and dose marks.
 * Journal entries, wearable days, labs, chart notes, clinicians and reminders stay whole in their
 * own stores because screens and exports read all of them together (a journal list, a lab panel,
 * a clinician list), so splitting them by month would only add reads without shrinking a view.
 */
export const HOT_DAYS = 90;
export const ARCHIVE_PREFIX = 'vl-arc:';

export type ArchiveKind = 'meals' | 'entries' | 'marks';
export type Row = Record<string, unknown>;

interface KindDef {
  store: string;
  field: string;
  /** Local calendar day the row belongs to. */
  day: (r: Row) => string;
  /** Identity used to merge and dedupe. Dose marks have no id; their slot on a day is the identity. */
  key: (r: Row) => string;
}

export const KINDS: Record<ArchiveKind, KindDef> = {
  meals: { store: 'vl-nutrition', field: 'meals', day: (r) => dayKey(String(r.eatenAt)), key: (r) => String(r.id) },
  entries: { store: 'vl-log', field: 'entries', day: (r) => dayKey(String(r.measuredAt)), key: (r) => String(r.id) },
  marks: { store: 'vl-doses', field: 'marks', day: (r) => String(r.day), key: (r) => `${String(r.medID)}|${String(r.profileID)}|${String(r.day)}|${String(r.slot)}` },
};

export const ARCHIVE_KINDS = Object.keys(KINDS) as ArchiveKind[];

export interface Segment {
  v: 1;
  kind: ArchiveKind;
  month: string;
  rows: Row[];
}

/** The first local day that stays live. Rows on earlier days are archived. */
export function hotCutoff(now: number = Date.now(), days: number = HOT_DAYS): string {
  return dayKey(addDays(startOfDay(now), -days));
}

export const segmentKey = (kind: ArchiveKind, month: string) => `${ARCHIVE_PREFIX}${kind}:${month}`;
export const isSegmentKey = (key: string) => key.startsWith(ARCHIVE_PREFIX);

export function parseSegmentKey(key: string): { kind: ArchiveKind; month: string } | null {
  const m = /^vl-arc:(meals|entries|marks):(\d{4}-\d{2})$/.exec(key);
  return m ? { kind: m[1] as ArchiveKind, month: m[2] } : null;
}

export function readSegment(kv: KV, kind: ArchiveKind, month: string): Segment {
  return readJSON<Segment>(kv, segmentKey(kind, month)) ?? { v: 1, kind, month, rows: [] };
}

export function writeSegment(kv: KV, seg: Segment): void {
  if (seg.rows.length === 0) {
    kv.remove(segmentKey(seg.kind, seg.month));
    return;
  }
  writeJSON(kv, segmentKey(seg.kind, seg.month), seg);
}

/** Months that hold archived rows for a kind, oldest first. */
export function listSegments(kv: KV, kind: ArchiveKind): string[] {
  return kv
    .keys()
    .map(parseSegmentKey)
    .filter((p): p is { kind: ArchiveKind; month: string } => p !== null && p.kind === kind)
    .map((p) => p.month)
    .sort();
}

/** Archived rows whose local day falls in [fromDay, toDay]. Either bound may be null for open-ended. */
export function rehydrateRange(kv: KV, kind: ArchiveKind, fromDay: string | null, toDay: string | null = null): Row[] {
  const def = KINDS[kind];
  const out: Row[] = [];
  for (const month of listSegments(kv, kind)) {
    if (fromDay && month < fromDay.slice(0, 7)) continue;
    if (toDay && month > toDay.slice(0, 7)) continue;
    for (const r of readSegment(kv, kind, month).rows) {
      const d = def.day(r);
      if (fromDay && d < fromDay) continue;
      if (toDay && d > toDay) continue;
      out.push(r);
    }
  }
  return out;
}

const ENTRY_META = ['sleepHours', 'timeInBedHours', 'wakeAt', 'bedAt'];

/**
 * Log entries holding the newest value of any field for their profile stay live, whatever their
 * age, so "previous value" hints and once-a-year readings (an eye exam) never need the archive.
 */
export function pinnedEntryIDs(rows: Row[]): Set<string> {
  const best = new Map<string, Row>();
  const offer = (slot: string, r: Row) => {
    const cur = best.get(slot);
    if (!cur || String(r.measuredAt) > String(cur.measuredAt)) best.set(slot, r);
  };
  for (const r of rows) {
    const pid = String(r.profileID);
    const values = (r.values ?? {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(values)) {
      if (v === undefined || v === '') continue;
      offer(`${pid}|${k}`, r);
    }
    for (const k of ENTRY_META) {
      if (r[k] !== undefined) offer(`${pid}|:${k}`, r);
    }
  }
  return new Set([...best.values()].map((r) => String(r.id)));
}

function hotRows(st: Persisted | null, field: string): Row[] {
  const v = st?.state[field];
  return Array.isArray(v) ? (v as Row[]) : [];
}

/** How many live rows of a kind are due to move into the archive. */
export function pendingCount(kv: KV, kind: ArchiveKind, cutoff: string): number {
  const def = KINDS[kind];
  const rows = hotRows(readJSON<Persisted>(kv, def.store), def.field);
  const pinned = kind === 'entries' ? pinnedEntryIDs(rows) : new Set<string>();
  return rows.filter((r) => def.day(r) < cutoff && !pinned.has(String(r.id))).length;
}

/**
 * Moves live rows older than `cutoff` into their month segments. Every segment is written before
 * the live row is trimmed, and merging is by identity, so running it again after an interruption
 * gives the same result with nothing lost or doubled.
 */
export function compactKind(kv: KV, kind: ArchiveKind, cutoff: string): number {
  const def = KINDS[kind];
  const st = readJSON<Persisted>(kv, def.store);
  const rows = hotRows(st, def.field);
  if (!st || rows.length === 0) return 0;
  const pinned = kind === 'entries' ? pinnedEntryIDs(rows) : new Set<string>();
  const old = rows.filter((r) => def.day(r) < cutoff && !pinned.has(String(r.id)));
  if (old.length === 0) return 0;
  const byMonth = new Map<string, Row[]>();
  for (const r of old) {
    const month = def.day(r).slice(0, 7);
    byMonth.set(month, [...(byMonth.get(month) ?? []), r]);
  }
  for (const [month, moving] of byMonth) {
    const seg = readSegment(kv, kind, month);
    const incoming = new Set(moving.map(def.key));
    seg.rows = [...seg.rows.filter((r) => !incoming.has(def.key(r))), ...moving];
    writeSegment(kv, seg);
  }
  const moved = new Set(old.map(def.key));
  st.state[def.field] = rows.filter((r) => !moved.has(def.key(r)));
  writeJSON(kv, def.store, st);
  return old.length;
}

export function compactAll(kv: KV, cutoff: string): number {
  return ARCHIVE_KINDS.reduce((n, k) => n + compactKind(kv, k, cutoff), 0);
}

/**
 * Edits archived rows. `fn` returns the new row, or null to remove it. A row whose new day is in the
 * hot window is taken out of the archive and handed back so the caller can put it in the live store.
 */
export function mutateArchived(kv: KV, kind: ArchiveKind, match: (r: Row) => boolean, fn: (r: Row) => Row | null, cutoff: string): { found: number; toHot: Row[] } {
  const def = KINDS[kind];
  let found = 0;
  const toHot: Row[] = [];
  const moves: Row[] = [];
  for (const month of listSegments(kv, kind)) {
    const seg = readSegment(kv, kind, month);
    let changed = false;
    const kept: Row[] = [];
    for (const r of seg.rows) {
      if (!match(r)) {
        kept.push(r);
        continue;
      }
      found += 1;
      changed = true;
      const next = fn(r);
      if (next === null) continue;
      const day = def.day(next);
      if (day >= cutoff) {
        toHot.push(next);
        continue;
      }
      if (day.slice(0, 7) === month) kept.push(next);
      else moves.push(next);
    }
    if (!changed) continue;
    seg.rows = kept;
    writeSegment(kv, seg);
  }
  for (const r of moves) {
    const seg = readSegment(kv, kind, def.day(r).slice(0, 7));
    seg.rows = [...seg.rows.filter((x) => def.key(x) !== def.key(r)), r];
    writeSegment(kv, seg);
  }
  return { found, toHot };
}

export function removeArchiveOf(kv: KV, kinds: ArchiveKind[] = ARCHIVE_KINDS): void {
  for (const key of kv.keys()) {
    const p = parseSegmentKey(key);
    if (p && kinds.includes(p.kind)) kv.remove(key);
  }
}
