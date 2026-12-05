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

export const STORE_KEYS = ['vl-profiles', 'vl-log', 'vl-nutrition', 'vl-labs', 'vl-prefs', 'vl-wearables', 'vl-settings'] as const;

/** Bump with every data-shape change; `migrate` runs once per step. */
export const SCHEMA_VERSION = 2;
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

/** Runs before any store hydrates. v1 → v2 only adds optional fields, so it is a backup plus a version stamp. */
export function migrateStorage(): void {
  const from = currentSchema();
  if (from >= SCHEMA_VERSION) return;
  writeSafetyBackup(`Upgrade from schema ${from} to ${SCHEMA_VERSION}`);
  Storage.setItemSync(SCHEMA_KEY, String(SCHEMA_VERSION));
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
    { label: 'Lab results', count: pick('vl-labs', 'results') },
    { label: 'Medications', count: pick('vl-labs', 'meds') },
  ];
}
