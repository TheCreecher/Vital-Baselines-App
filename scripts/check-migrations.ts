/**
 * Upgrades schema 1–4 fixtures to schema 5 and checks nothing is lost. Run with: TZ=America/Chicago bun scripts/check-migrations.ts
 */
import { compactAll, hotCutoff, rehydrateRange } from '../src/lib/storage-core/archive';
import { memoryKV } from '../src/lib/storage-core/kv';
import { countRecords, currentSchema, migrateKV, readAll, readSafety, SCHEMA_VERSION } from '../src/lib/storage-core/migrate';
import { fixture, NOW, AT } from './fixtures/storage-fixtures';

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

const count = (stores: Record<string, unknown>, label: string) => countRecords(stores).find((c) => c.label === label)?.count ?? -1;
const state = (stores: Record<string, unknown>, key: string) => (stores[key] as { state: Record<string, unknown> } | undefined)?.state ?? {};

for (const from of [1, 2, 3, 4]) {
  const f = fixture(from);
  const kv = memoryKV(f.seed);
  const before = readAll(kv);
  const res = migrateKV(kv, AT);
  check(`v${from}: migration ran`, res.ran && res.from === from);
  check(`v${from}: schema is ${SCHEMA_VERSION}`, currentSchema(kv) === SCHEMA_VERSION);
  check(`v${from}: safety backup holds the pre-upgrade data`, JSON.stringify(readSafety(kv)?.stores) === JSON.stringify(before));
  compactAll(kv, hotCutoff(NOW));
  const after = readAll(kv);

  for (const label of ['Log entries', 'Meals', 'Dose marks', 'Lab results', 'Medications', 'Recipes', 'Planned meals', 'Chart notes']) {
    check(`v${from}: ${label} count kept`, count(after, label) === f.expected[label], `got ${count(after, label)}, want ${f.expected[label]}`);
  }

  const labs = state(after, 'vl-labs');
  const stamped = (rows: unknown) => (rows as { createdAt?: string; updatedAt?: string }[]).every((r) => typeof r.createdAt === 'string' && typeof r.updatedAt === 'string');
  check(`v${from}: lab results stamped`, stamped(labs.results));
  check(`v${from}: meds stamped`, stamped(labs.meds));
  check(`v${from}: conditions stamped`, stamped(labs.conditions));
  check(`v${from}: presets stamped`, stamped(state(after, 'vl-nutrition').saved));
  const allEntries = [...(state(after, 'vl-log').entries as unknown[]), ...rehydrateRange(kv, 'entries', null)];
  check(`v${from}: every log entry stamped, archived ones too`, stamped(allEntries));
  const allMeals = [...(state(after, 'vl-nutrition').meals as unknown[]), ...rehydrateRange(kv, 'meals', null)];
  check(`v${from}: every meal stamped with a source`, stamped(allMeals) && (allMeals as { source?: string }[]).every((m) => typeof m.source === 'string'));

  const firstEntry = (f.seedState('vl-log').entries as { id: string; measuredAt: string; values: unknown }[]).find((e) => !e.id.startsWith('seed-'));
  const found = (allEntries as { id: string; measuredAt: string; values: unknown; createdAt: string }[]).find((e) => e.id === firstEntry?.id);
  check(`v${from}: entry fields untouched`, JSON.stringify(found?.values) === JSON.stringify(firstEntry?.values) && found?.measuredAt === firstEntry?.measuredAt);
  check(`v${from}: entry createdAt taken from measuredAt`, found?.createdAt === new Date(firstEntry?.measuredAt ?? '').toISOString());

  check(`v${from}: tiers untouched`, JSON.stringify(state(after, 'vl-nutrition').tiers) === JSON.stringify(f.seedState('vl-nutrition').tiers));
  check(`v${from}: paste aliases untouched`, JSON.stringify(state(after, 'vl-nutrition').pasteAliases) === JSON.stringify(f.seedState('vl-nutrition').pasteAliases));

  const sel = state(after, 'vl-selection').byProfile as Record<string, string[]>;
  check(`v${from}: selection keeps its picks`, f.seedSelection.every((k) => sel['p-1'].includes(k)));
  check(`v${from}: schema-4 keys present`, ['macro:carbs', 'micro:total_sugar', 'micro:natural_sugar'].every((k) => sel['p-1'].includes(k)));
  check(`v${from}: no seed- rows survive`, !JSON.stringify(after).includes('"id":"seed-'));

  const again = readAll(kv);
  migrateKV(kv, AT);
  compactAll(kv, hotCutoff(NOW));
  check(`v${from}: a second run changes nothing`, JSON.stringify(readAll(kv)) === JSON.stringify(again));
}

const fresh = memoryKV();
check('empty install: nothing to back up', migrateKV(fresh, AT).ran && readSafety(fresh) === null);

console.log(`check-migrations: ${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
