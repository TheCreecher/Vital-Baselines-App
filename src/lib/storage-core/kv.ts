/**
 * The storage core talks to this, never to expo-sqlite directly, so the check scripts can run every
 * migration, compaction and restore against an in-memory map exactly as the app runs them on disk.
 */
export interface KV {
  get: (key: string) => string | null;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
  keys: () => string[];
}

export function memoryKV(seed: Record<string, string> = {}): KV & { dump: () => Record<string, string> } {
  const map = new Map(Object.entries(seed));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
    keys: () => [...map.keys()],
    dump: () => Object.fromEntries([...map.entries()].sort(([a], [b]) => a.localeCompare(b))),
  };
}

export interface Persisted {
  state: Record<string, unknown>;
  version?: number;
}

export function readJSON<T>(kv: KV, key: string): T | null {
  const raw = kv.get(key);
  return raw ? (JSON.parse(raw) as T) : null;
}

export function writeJSON(kv: KV, key: string, value: unknown): void {
  kv.set(key, JSON.stringify(value));
}
