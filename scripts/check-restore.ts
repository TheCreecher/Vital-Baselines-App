/**
 * Restoring older backups goes through the same steps as an upgrade (G1), and a partial backup
 * leaves the stores it lacks alone unless the person picks Replace everything (G2).
 * Run with: TZ=America/Chicago bun scripts/check-restore.ts
 */
import { compactAll, hotCutoff, rehydrateRange } from '../src/lib/storage-core/archive';
import { memoryKV, readJSON, type Persisted } from '../src/lib/storage-core/kv';
import { countRecords, currentSchema, migrateKV, readAll, readSafety, restorePayload, SCHEMA_VERSION, type BackupPayload } from '../src/lib/storage-core/migrate';
import { AT, fixture, NOW } from './fixtures/storage-fixtures';

let failures = 0;
let passes = 0;
function check(label: string, ok: boolean, detail = '') {
  if (ok) {
    passes++;
    return;
  }
  failures++;
  console.error(`FAIL ${label}${detail === '' ? '' : `  (${detail})`}`);
}

const cutoff = hotCutoff(NOW);
const storesOf = (seed: Record<string, string>) => Object.fromEntries(Object.entries(seed).filter(([k]) => k !== 'vl-schema-version').map(([k, v]) => [k, JSON.parse(v) as unknown]));

// G1: a backup restored on v5 equals the same data upgraded on the device
for (const from of [1, 2, 3, 4]) {
  const f = fixture(from);
  const upgraded = memoryKV(f.seed);
  migrateKV(upgraded, AT);
  compactAll(upgraded, cutoff);

  const restored = memoryKV();
  const payload: BackupPayload = { app: 'vital-baselines', version: 2, ...(from > 1 ? { schemaVersion: from } : {}), exportedAt: AT, stores: storesOf(f.seed) };
  restorePayload(restored, payload, 'replace', cutoff, AT);
  check(`v${from} backup restored equals a v${from} device upgraded`, JSON.stringify(readAll(restored)) === JSON.stringify(readAll(upgraded)));
  check(`v${from} restore marks schema ${SCHEMA_VERSION}`, currentSchema(restored) === SCHEMA_VERSION);
}

// Restoring a current backup changes nothing
const base = memoryKV(fixture(4).seed);
migrateKV(base, AT);
compactAll(base, cutoff);
const current = memoryKV();
restorePayload(current, { schemaVersion: SCHEMA_VERSION, stores: readAll(base) }, 'replace', cutoff, AT);
check('a v5 backup restores exactly', JSON.stringify(readAll(current)) === JSON.stringify(readAll(base)));

// G2: partial restore, keep mode
const device = memoryKV(fixture(4).seed);
migrateKV(device, AT);
compactAll(device, cutoff);
const deviceBefore = readAll(device);
const partial: BackupPayload = {
  schemaVersion: 5,
  stores: {
    'vl-labs': { state: { results: [{ id: 'lr-new', profileID: 'p-1', analyte: 'a1c', value: '5.9', unit: '%', date: '2026-12-01' }], meds: [], conditions: [], topics: [] }, version: 0 },
    'vl-doses': { state: { marks: [] }, version: 0 },
  },
};
restorePayload(device, partial, 'keep', cutoff, AT);
const after = readAll(device);
check('safety snapshot taken before restore', JSON.stringify(readSafety(device)?.stores) === JSON.stringify(deviceBefore));
check('keep: store in the file is replaced', JSON.stringify(after['vl-labs']) === JSON.stringify(partial.stores['vl-labs']));
check('keep: log store missing from the file is kept', JSON.stringify(after['vl-log']) === JSON.stringify(deviceBefore['vl-log']));
check('keep: nutrition missing from the file is kept', JSON.stringify(after['vl-nutrition']) === JSON.stringify(deviceBefore['vl-nutrition']));
check('keep: archived meals and entries are kept', rehydrateRange(device, 'meals', null).length > 0 && rehydrateRange(device, 'entries', null).length > 0);
check('keep: doses in the file replace their archive too', rehydrateRange(device, 'marks', null).length === 0 && ((readJSON<Persisted>(device, 'vl-doses')?.state.marks as unknown[]) ?? []).length === 0);

// G2: replace everything
const wipe = memoryKV(fixture(4).seed);
migrateKV(wipe, AT);
compactAll(wipe, cutoff);
restorePayload(wipe, partial, 'replace', cutoff, AT);
const wiped = readAll(wipe);
check('replace: only the file stores remain', JSON.stringify(Object.keys(wiped).sort()) === JSON.stringify(['vl-doses', 'vl-labs']));
check('replace: no archive is left behind', rehydrateRange(wipe, 'meals', null).length === 0 && rehydrateRange(wipe, 'entries', null).length === 0);

// Counts shown before a restore include archived rows
const counts = countRecords(readAll(base));
const f4 = fixture(4);
check('counts include archived meals', counts.find((c) => c.label === 'Meals')?.count === f4.expected.Meals);
check('counts include archived entries', counts.find((c) => c.label === 'Log entries')?.count === f4.expected['Log entries']);

console.log(`check-restore: ${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
