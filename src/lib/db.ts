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

export const STORE_KEYS = ['vl-profiles', 'vl-log', 'vl-nutrition', 'vl-labs', 'vl-prefs', 'vl-wearables'] as const;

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
