import Storage from 'expo-sqlite/kv-store';
import type { StateStorage } from 'zustand/middleware';
import type { KV } from './storage-core/kv';
import { countRecords as countCore, migrateKV, readAll, readSafety, restorePayload, writeAll, writeSafety, type BackupPayload, type RestoreMode, type SafetyBackup } from './storage-core/migrate';
import { hotCutoff } from './storage-core/archive';

export { SCHEMA_VERSION, STORE_KEYS, type BackupPayload, type RestoreMode, type SafetyBackup } from './storage-core/migrate';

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

export const deviceKV: KV = {
  get: (k) => Storage.getItemSync(k),
  set: (k, v) => Storage.setItemSync(k, v),
  remove: (k) => {
    Storage.removeItemSync(k);
  },
  keys: () => Storage.getAllKeysSync(),
};

export function readAllStores(): Record<string, unknown> {
  return readAll(deviceKV);
}

export function writeAllStores(data: Record<string, unknown>, mode: RestoreMode = 'keep'): void {
  writeAll(deviceKV, data, mode);
}

export function writeSafetyBackup(reason: string): void {
  writeSafety(deviceKV, reason, new Date().toISOString());
}

export function readSafetyBackup(): SafetyBackup | null {
  return readSafety(deviceKV);
}

/** Runs before any store hydrates (see boot.ts). */
export function migrateStorage(): boolean {
  return migrateKV(deviceKV, new Date().toISOString()).ran;
}

/** Brings an older backup up to the current schema, writes it, and moves its old rows to the archive. */
export function restoreBackup(payload: BackupPayload, mode: RestoreMode): void {
  restorePayload(deviceKV, payload, mode, hotCutoff(), new Date().toISOString());
}

export const countRecords = countCore;
