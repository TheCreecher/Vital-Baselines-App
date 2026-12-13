import { localTime } from '../dates';
import { ARCHIVE_KINDS, compactAll, isSegmentKey, KINDS, parseSegmentKey, type Segment } from './archive';
import { memoryKV, readJSON, writeJSON, type KV, type Persisted } from './kv';

export const STORE_KEYS = ['vl-profiles', 'vl-log', 'vl-nutrition', 'vl-labs', 'vl-prefs', 'vl-wearables', 'vl-settings', 'vl-selection', 'vl-annotations', 'vl-mind', 'vl-doses', 'vl-clinicians', 'vl-reminders'] as const;

/** Bump with every data-shape change; each step below runs once, in order. */
export const SCHEMA_VERSION = 5;
export const SCHEMA_KEY = 'vl-schema-version';
export const SAFETY_KEY = 'vl-safety-backup';

type Row = { id: string; profileID?: string } & Record<string, unknown>;

export function currentSchema(kv: KV): number {
  const raw = kv.get(SCHEMA_KEY);
  return raw ? Number(raw) : 1;
}

/** Every store row plus every archive segment, keyed as on disk. */
export function readAll(kv: KV): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of STORE_KEYS) {
    const v = readJSON(kv, key);
    if (v !== null) out[key] = v;
  }
  for (const key of kv.keys().filter(isSegmentKey).sort()) {
    const v = readJSON(kv, key);
    if (v !== null) out[key] = v;
  }
  return out;
}

export type RestoreMode = 'keep' | 'replace';

/**
 * `replace` makes the device hold exactly what the payload holds. `keep` leaves any store missing
 * from the payload as it is; a store that is present replaces its own archive too, so its history
 * is never a mix of two devices.
 */
export function writeAll(kv: KV, data: Record<string, unknown>, mode: RestoreMode): void {
  for (const key of STORE_KEYS) {
    const value = data[key];
    if (value) {
      writeJSON(kv, key, value);
      continue;
    }
    if (mode === 'replace') kv.remove(key);
  }
  const clearKinds = ARCHIVE_KINDS.filter((k) => mode === 'replace' || data[KINDS[k].store] !== undefined);
  for (const key of kv.keys()) {
    const p = parseSegmentKey(key);
    if (p && clearKinds.includes(p.kind)) kv.remove(key);
  }
  for (const [key, value] of Object.entries(data)) {
    const p = parseSegmentKey(key);
    if (!p || !value) continue;
    if (!clearKinds.includes(p.kind) && mode === 'keep') continue;
    writeJSON(kv, key, value);
  }
}

export interface SafetyBackup {
  takenAt: string;
  reason: string;
  schemaVersion: number;
  stores: Record<string, unknown>;
}

/** Snapshot every store and segment before anything rewrites them (an upgrade or a restore). */
export function writeSafety(kv: KV, reason: string, at: string): void {
  const stores = readAll(kv);
  if (Object.keys(stores).length === 0) return;
  const snap: SafetyBackup = { takenAt: at, reason, schemaVersion: currentSchema(kv), stores };
  writeJSON(kv, SAFETY_KEY, snap);
}

export function readSafety(kv: KV): SafetyBackup | null {
  return readJSON<SafetyBackup>(kv, SAFETY_KEY);
}

const OLD_PROFILE = 'p-michael';
const OLD_SLOTS = ['slot-1', 'slot-2'];

/**
 * Schema 3: builds before v3 filled a fresh install with sample rows (`seed-` ids, two `slot-` meal
 * slots, a sample wearable import) under a named profile. Strip exactly those; keep anything typed in.
 */
function purgeAutoSample(kv: KV): void {
  let realRows = 0;
  const strip = (key: string, fields: string[], extra: (r: Row) => boolean = () => false) => {
    const st = readJSON<Persisted>(kv, key);
    if (!st) return;
    for (const f of fields) {
      const rows = st.state[f];
      if (!Array.isArray(rows)) continue;
      const kept = (rows as Row[]).filter((r) => !r.id.startsWith('seed-') && !extra(r));
      st.state[f] = kept;
      if (f !== 'slots') realRows += kept.length;
    }
    writeJSON(kv, key, st);
  };
  strip('vl-log', ['entries']);
  strip('vl-nutrition', ['meals', 'saved', 'slots'], (r) => OLD_SLOTS.includes(r.id));
  strip('vl-labs', ['results', 'meds', 'conditions', 'topics']);

  const log = readJSON<Persisted>(kv, 'vl-log');
  if (log?.state.drafts) {
    const drafts = { ...(log.state.drafts as Record<string, unknown>) };
    delete drafts[OLD_PROFILE];
    log.state.drafts = drafts;
    writeJSON(kv, 'vl-log', log);
  }

  const wear = readJSON<Persisted>(kv, 'vl-wearables');
  if (wear) {
    const imports = { ...((wear.state.imports ?? {}) as Record<string, { sample?: boolean }>) };
    const samplePIDs = Object.keys(imports).filter((k) => imports[k]?.sample);
    for (const k of samplePIDs) delete imports[k];
    wear.state.imports = imports;
    wear.state.days = ((wear.state.days as Row[]) ?? []).filter((d) => !samplePIDs.includes(d.profileID ?? ''));
    writeJSON(kv, 'vl-wearables', wear);
  }

  const prof = readJSON<Persisted>(kv, 'vl-profiles');
  if (!prof) return;
  const profiles = (prof.state.profiles as (Row & { name: string })[]) ?? [];
  const onlyAuto = profiles.length === 1 && profiles[0].id === OLD_PROFILE;
  if (onlyAuto && realRows === 0) {
    kv.remove('vl-profiles');
    const settings = readJSON<Persisted>(kv, 'vl-settings');
    if (settings) {
      settings.state.onboarded = false;
      writeJSON(kv, 'vl-settings', settings);
    }
    return;
  }
  prof.state.profiles = profiles.map((p) => (p.id === OLD_PROFILE && p.name === 'Michael' ? { ...p, name: 'Default Profile' } : p));
  writeJSON(kv, 'vl-profiles', prof);
}

/**
 * Schema 4: total carbs and the sugar breakdown join the catalog. Profiles that already picked
 * their metrics get only these new keys turned on; nothing they chose before changes.
 */
function addPhase1SelectionKeys(kv: KV): void {
  const parsed = readJSON<{ state?: { byProfile?: Record<string, string[]> } }>(kv, 'vl-selection');
  const byProfile = parsed?.state?.byProfile;
  if (!parsed || !byProfile) return;
  const added = ['macro:carbs', 'micro:total_sugar', 'micro:natural_sugar'];
  for (const [pid, keys] of Object.entries(byProfile)) {
    if (!Array.isArray(keys)) continue;
    byProfile[pid] = [...keys, ...added.filter((k) => !keys.includes(k))];
  }
  writeJSON(kv, 'vl-selection', parsed);
}

function stampFrom(source: unknown, fallback: string): string {
  if (typeof source !== 'string' || source === '') return fallback;
  const t = localTime(source);
  return Number.isFinite(t) ? new Date(t).toISOString() : fallback;
}

/** Adds createdAt/updatedAt where missing; every other field, and every row, is left as it was. */
function stampRows(rows: unknown, sourceField: string | null, at: string): unknown {
  if (!Array.isArray(rows)) return rows;
  return (rows as Row[]).map((r) => {
    if (r.createdAt && r.updatedAt) return r;
    const created = typeof r.createdAt === 'string' ? r.createdAt : stampFrom(sourceField ? r[sourceField] : null, at);
    return { ...r, createdAt: created, updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : created };
  });
}

/** Meals from before sources were recorded were typed in by hand, as the nutrition store's own upgrade assumes. */
function withMealSource(rows: Row[]): Row[] {
  return rows.map((r) => (r.source ? r : { ...r, source: 'manual' }));
}

/**
 * Schema 5: ISO 8601 createdAt/updatedAt on log entries, lab results, medications, conditions and
 * saved presets. Taken from the row's own date where it has one, so the result never depends on
 * the day the upgrade ran. Rows that move to the archive are stamped first, here, before they move.
 */
function backfillTimestamps(kv: KV, at: string): void {
  const patch = (key: string, fields: [string, string | null][]) => {
    const st = readJSON<Persisted>(kv, key);
    if (!st) return;
    for (const [field, source] of fields) st.state[field] = stampRows(st.state[field], source, at);
    writeJSON(kv, key, st);
  };
  patch('vl-log', [['entries', 'measuredAt']]);
  patch('vl-labs', [
    ['results', 'date'],
    ['meds', 'startDate'],
    ['conditions', 'diagnosedAt'],
  ]);
  patch('vl-nutrition', [
    ['saved', null],
    ['meals', 'eatenAt'],
  ]);
  const nut = readJSON<Persisted>(kv, 'vl-nutrition');
  if (nut && Array.isArray(nut.state.meals)) {
    nut.state.meals = withMealSource(nut.state.meals as Row[]);
    writeJSON(kv, 'vl-nutrition', nut);
  }
  for (const key of kv.keys()) {
    const p = parseSegmentKey(key);
    if (!p || p.kind === 'marks') continue;
    const seg = readJSON<Segment>(kv, key);
    if (!seg) continue;
    const stamped = stampRows(seg.rows, p.kind === 'entries' ? 'measuredAt' : 'eatenAt', at) as Segment['rows'];
    seg.rows = p.kind === 'meals' ? withMealSource(stamped as Row[]) : stamped;
    writeJSON(kv, key, seg);
  }
}

/** Runs every step from `from` up to SCHEMA_VERSION on whatever the KV holds. */
export function runSteps(kv: KV, from: number, at: string): void {
  if (from < 3) purgeAutoSample(kv);
  if (from < 4) addPhase1SelectionKeys(kv);
  if (from < 5) backfillTimestamps(kv, at);
}

/**
 * Upgrades the on-device data. The rows that move out of the live stores are moved later, in
 * chunks, by the app's preparing step (compactKind per kind), so an upgrade never blocks the
 * first frame on a large history.
 */
export function migrateKV(kv: KV, at: string): { from: number; ran: boolean } {
  const from = currentSchema(kv);
  if (from >= SCHEMA_VERSION) return { from, ran: false };
  writeSafety(kv, `Upgrade from schema ${from} to ${SCHEMA_VERSION}`, at);
  runSteps(kv, from, at);
  kv.set(SCHEMA_KEY, String(SCHEMA_VERSION));
  return { from, ran: true };
}

export interface BackupPayload {
  app?: string;
  version?: number;
  schemaVersion?: number;
  exportedAt?: string;
  stores: Record<string, unknown>;
}

/**
 * Brings a backup's stores up to the current schema with the same steps an upgrade runs, so a v2
 * backup restored here equals a v2 device that upgraded. A backup with no schemaVersion predates
 * the field and is treated as schema 1.
 */
export function migrateRestored(payload: BackupPayload, at: string): Record<string, unknown> {
  const from = typeof payload.schemaVersion === 'number' ? payload.schemaVersion : 1;
  const seed: Record<string, string> = {};
  for (const [key, value] of Object.entries(payload.stores ?? {})) {
    if (value === undefined || value === null) continue;
    seed[key] = JSON.stringify(value);
  }
  const kv = memoryKV(seed);
  if (from < SCHEMA_VERSION) runSteps(kv, from, at);
  return readAll(kv);
}

/** Restore: snapshot, migrate the file, write it, move old rows to the archive, mark the schema. */
export function restorePayload(kv: KV, payload: BackupPayload, mode: RestoreMode, cutoff: string, at: string): void {
  writeSafety(kv, 'Before restoring a backup', at);
  const data = migrateRestored(payload, at);
  writeAll(kv, data, mode);
  compactAll(kv, cutoff);
  kv.set(SCHEMA_KEY, String(SCHEMA_VERSION));
}

interface Countable {
  state?: Record<string, unknown>;
}

/** Record counts per store, archive included, shown before a restore so the person can confirm the file. */
export function countRecords(stores: Record<string, unknown>): { label: string; count: number }[] {
  const pick = (key: string, field: string) => {
    const st = (stores[key] as Countable | undefined)?.state;
    const v = st?.[field];
    return Array.isArray(v) ? v.length : 0;
  };
  const archived = (kind: 'meals' | 'entries' | 'marks') =>
    Object.entries(stores).reduce((n, [key, value]) => {
      const p = parseSegmentKey(key);
      if (!p || p.kind !== kind) return n;
      const rows = (value as Segment | undefined)?.rows;
      return n + (Array.isArray(rows) ? rows.length : 0);
    }, 0);
  const hasDoses = stores['vl-doses'] !== undefined || archived('marks') > 0;
  return [
    { label: 'Profiles', count: pick('vl-profiles', 'profiles') },
    { label: 'Log entries', count: pick('vl-log', 'entries') + archived('entries') },
    { label: 'Meals', count: pick('vl-nutrition', 'meals') + archived('meals') },
    { label: 'Recipes', count: pick('vl-nutrition', 'recipes') },
    { label: 'Planned meals', count: pick('vl-nutrition', 'plans') },
    { label: 'Grocery items', count: pick('vl-nutrition', 'grocery') },
    { label: 'Lab results', count: pick('vl-labs', 'results') },
    { label: 'Medications', count: pick('vl-labs', 'meds') },
    { label: 'Chart notes', count: pick('vl-annotations', 'notes') },
    ...(stores['vl-mind'] === undefined
      ? []
      : [
          { label: 'Journal entries', count: pick('vl-mind', 'entries') },
          { label: 'Custom tags', count: pick('vl-mind', 'customTags') },
        ]),
    ...(hasDoses ? [{ label: 'Dose marks', count: pick('vl-doses', 'marks') + archived('marks') }] : []),
    ...(stores['vl-clinicians'] === undefined ? [] : [{ label: 'Clinicians', count: pick('vl-clinicians', 'clinicians') }]),
    ...(stores['vl-reminders'] === undefined ? [] : [{ label: 'Reminders', count: pick('vl-reminders', 'reminders') }]),
  ];
}
