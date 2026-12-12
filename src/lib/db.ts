import Storage from 'expo-sqlite/kv-store';
import type { StateStorage } from 'zustand/middleware';

/**
 * Every health store persists into one on-device SQLite database (expo-sqlite's
 * key-value table). Nothing ever leaves the phone.
 */
export const sqliteStorage: StateStorage = {
  getItem: (name) => Storage.getItemSync(name),
  setItem: (name, value) => Storage.setItemSync(name, value),
  removeItem: (name) => {
    Storage.removeItemSync(name);
  },
};

export const STORE_KEYS = ['vl-profiles', 'vl-log', 'vl-nutrition', 'vl-labs', 'vl-prefs', 'vl-wearables', 'vl-settings', 'vl-selection', 'vl-annotations', 'vl-mind', 'vl-doses', 'vl-clinicians', 'vl-reminders'] as const;

/** Bump with every data-shape change; `migrate` runs once per step. */
export const SCHEMA_VERSION = 4;
const SCHEMA_KEY = 'vl-schema-version';
const SAFETY_KEY = 'vl-safety-backup';

export function readAllStores(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of STORE_KEYS) {
    const raw = Storage.getItemSync(key);
    if (!raw) continue;
    out[key] = JSON.parse(raw);
  }
  return out;
}

export function writeAllStores(data: Record<string, unknown>): void {
  for (const key of STORE_KEYS) {
    const value = data[key];
    if (!value) continue;
    Storage.setItemSync(key, JSON.stringify(value));
  }
}

export interface SafetyBackup {
  takenAt: string;
  reason: string;
  schemaVersion: number;
  stores: Record<string, unknown>;
}

/** Snapshot every store before anything rewrites them (an upgrade or a restore). */
export function writeSafetyBackup(reason: string): void {
  const stores = readAllStores();
  if (Object.keys(stores).length === 0) return;
  const snap: SafetyBackup = { takenAt: new Date().toISOString(), reason, schemaVersion: currentSchema(), stores };
  Storage.setItemSync(SAFETY_KEY, JSON.stringify(snap));
}

export function readSafetyBackup(): SafetyBackup | null {
  const raw = Storage.getItemSync(SAFETY_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as SafetyBackup;
}

function currentSchema(): number {
  const raw = Storage.getItemSync(SCHEMA_KEY);
  return raw ? Number(raw) : 1;
}

/** Runs before any store hydrates. v3 removes the sample data older builds wrote on first launch. */
export function migrateStorage(): void {
  const from = currentSchema();
  if (from >= SCHEMA_VERSION) return;
  writeSafetyBackup(`Upgrade from schema ${from} to ${SCHEMA_VERSION}`);
  if (from < 3) purgeAutoSample();
  if (from < 4) addPhase1SelectionKeys();
  Storage.setItemSync(SCHEMA_KEY, String(SCHEMA_VERSION));
}

type Row = { id: string; profileID?: string };
type Persisted = { state: Record<string, unknown>; version?: number };

const OLD_PROFILE = 'p-michael';
const OLD_SLOTS = ['slot-1', 'slot-2'];

function readStore(key: string): Persisted | null {
  const raw = Storage.getItemSync(key);
  return raw ? (JSON.parse(raw) as Persisted) : null;
}

/**
 * Builds before v3 filled a fresh install with sample rows (`seed-` ids, two `slot-` meal slots,
 * a sample wearable import) under a named profile. Strip exactly those; keep anything typed in.
 */
function purgeAutoSample(): void {
  let realRows = 0;
  const strip = (key: string, fields: string[], extra: (r: Row) => boolean = () => false) => {
    const st = readStore(key);
    if (!st) return;
    for (const f of fields) {
      const rows = st.state[f];
      if (!Array.isArray(rows)) continue;
      const kept = (rows as Row[]).filter((r) => !r.id.startsWith('seed-') && !extra(r));
      st.state[f] = kept;
      if (f !== 'slots') realRows += kept.length;
    }
    Storage.setItemSync(key, JSON.stringify(st));
  };
  strip('vl-log', ['entries']);
  strip('vl-nutrition', ['meals', 'saved', 'slots'], (r) => OLD_SLOTS.includes(r.id));
  strip('vl-labs', ['results', 'meds', 'conditions', 'topics']);

  const log = readStore('vl-log');
  if (log?.state.drafts) {
    const drafts = { ...(log.state.drafts as Record<string, unknown>) };
    delete drafts[OLD_PROFILE];
    log.state.drafts = drafts;
    Storage.setItemSync('vl-log', JSON.stringify(log));
  }

  const wear = readStore('vl-wearables');
  if (wear) {
    const imports = { ...(wear.state.imports as Record<string, { sample?: boolean }>) };
    const samplePIDs = Object.keys(imports).filter((k) => imports[k]?.sample);
    for (const k of samplePIDs) delete imports[k];
    wear.state.imports = imports;
    wear.state.days = ((wear.state.days as Row[]) ?? []).filter((d) => !samplePIDs.includes(d.profileID ?? ''));
    Storage.setItemSync('vl-wearables', JSON.stringify(wear));
  }

  const prof = readStore('vl-profiles');
  if (!prof) return;
  const profiles = (prof.state.profiles as (Row & { name: string })[]) ?? [];
  const onlyAuto = profiles.length === 1 && profiles[0].id === OLD_PROFILE;
  if (onlyAuto && realRows === 0) {
    Storage.removeItemSync('vl-profiles');
    const settings = readStore('vl-settings');
    if (settings) {
      settings.state.onboarded = false;
      Storage.setItemSync('vl-settings', JSON.stringify(settings));
    }
    return;
  }
  prof.state.profiles = profiles.map((p) => (p.id === OLD_PROFILE && p.name === 'Michael' ? { ...p, name: 'Default Profile' } : p));
  Storage.setItemSync('vl-profiles', JSON.stringify(prof));
}

interface Countable {
  state?: Record<string, unknown>;
}

/** Record counts per store, shown before a restore so the person can confirm the file is what they expect. */
export function countRecords(stores: Record<string, unknown>): { label: string; count: number }[] {
  const pick = (key: string, field: string) => {
    const st = (stores[key] as Countable | undefined)?.state;
    const v = st?.[field];
    return Array.isArray(v) ? v.length : 0;
  };
  return [
    { label: 'Profiles', count: pick('vl-profiles', 'profiles') },
    { label: 'Log entries', count: pick('vl-log', 'entries') },
    { label: 'Meals', count: pick('vl-nutrition', 'meals') },
    { label: 'Recipes', count: pick('vl-nutrition', 'recipes') },
    { label: 'Planned meals', count: pick('vl-nutrition', 'plans') },
    { label: 'Lab results', count: pick('vl-labs', 'results') },
    { label: 'Medications', count: pick('vl-labs', 'meds') },
    { label: 'Chart notes', count: pick('vl-annotations', 'notes') },
    ...(stores['vl-mind'] === undefined
      ? []
      : [
          { label: 'Journal entries', count: pick('vl-mind', 'entries') },
          { label: 'Custom tags', count: pick('vl-mind', 'customTags') },
        ]),
    ...(stores['vl-doses'] === undefined ? [] : [{ label: 'Dose marks', count: pick('vl-doses', 'marks') }]),
    ...(stores['vl-clinicians'] === undefined ? [] : [{ label: 'Clinicians', count: pick('vl-clinicians', 'clinicians') }]),
    ...(stores['vl-reminders'] === undefined ? [] : [{ label: 'Reminders', count: pick('vl-reminders', 'reminders') }]),
  ];
}

/**
 * Schema 4: total carbs and the sugar breakdown join the catalog. Profiles that already picked
 * their metrics get only these new keys turned on; nothing they chose before changes.
 */
function addPhase1SelectionKeys(): void {
  const raw = Storage.getItemSync('vl-selection');
  if (!raw) return;
  const parsed = JSON.parse(raw) as { state?: { byProfile?: Record<string, string[]> } };
  const byProfile = parsed.state?.byProfile;
  if (!byProfile) return;
  const added = ['macro:carbs', 'micro:total_sugar', 'micro:natural_sugar'];
  for (const [pid, keys] of Object.entries(byProfile)) {
    if (!Array.isArray(keys)) continue;
    byProfile[pid] = [...keys, ...added.filter((k) => !keys.includes(k))];
  }
  Storage.setItemSync('vl-selection', JSON.stringify(parsed));
}
