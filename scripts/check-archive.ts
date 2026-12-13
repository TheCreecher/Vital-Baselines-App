/**
 * Archive round-trip, month boundaries in local time, edits and moves inside the archive, and
 * export/import parity. Run with: TZ=America/Chicago bun scripts/check-archive.ts
 */
import { dayKey } from '../src/lib/dates';
import { compactAll, compactKind, hotCutoff, listSegments, mutateArchived, readSegment, rehydrateRange, segmentKey, writeSegment, type Row } from '../src/lib/storage-core/archive';
import { memoryKV, readJSON, type Persisted } from '../src/lib/storage-core/kv';
import { migrateKV, migrateRestored, readAll, writeAll, SCHEMA_VERSION } from '../src/lib/storage-core/migrate';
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

const hot = (kv: ReturnType<typeof memoryKV>, store: string, field: string) => (readJSON<Persisted>(kv, store)?.state[field] ?? []) as Row[];
const ids = (rows: Row[]) => rows.map((r) => String(r.id)).sort();

const cutoff = hotCutoff(NOW);
check('cutoff is 90 local days back', cutoff === dayKey(new Date(2026, 11, 13 - 90)), cutoff);

const kv = memoryKV(fixture(4).seed);
migrateKV(kv, AT);
const beforeEntries = ids(hot(kv, 'vl-log', 'entries'));
const beforeMeals = ids(hot(kv, 'vl-nutrition', 'meals'));
const beforeMarks = hot(kv, 'vl-doses', 'marks').length;
const moved = compactAll(kv, cutoff);
check('something moved', moved > 0, String(moved));

// Round trip
check('entries round-trip', JSON.stringify(ids([...hot(kv, 'vl-log', 'entries'), ...rehydrateRange(kv, 'entries', null)])) === JSON.stringify(beforeEntries));
check('meals round-trip', JSON.stringify(ids([...hot(kv, 'vl-nutrition', 'meals'), ...rehydrateRange(kv, 'meals', null)])) === JSON.stringify(beforeMeals));
check('marks round-trip', hot(kv, 'vl-doses', 'marks').length + rehydrateRange(kv, 'marks', null).length === beforeMarks);
check('no live meal is older than the cutoff', hot(kv, 'vl-nutrition', 'meals').every((m) => dayKey(String(m.eatenAt)) >= cutoff));
check('no archived meal is inside the window', rehydrateRange(kv, 'meals', null).every((m) => dayKey(String(m.eatenAt)) < cutoff));
check('7D/30D/90D never touch the archive', rehydrateRange(kv, 'meals', cutoff).length === 0 && rehydrateRange(kv, 'entries', cutoff).length === 0 && rehydrateRange(kv, 'marks', cutoff).length === 0);

// Pinned entries
const liveEntries = ids(hot(kv, 'vl-log', 'entries'));
check('newest eye exam stays live', liveEntries.includes('e-eye'));
check('newest waist reading stays live', liveEntries.includes('e-dateonly'));

// Month boundaries in local time
const sept = readSegment(kv, 'meals', '2026-06').rows.map((r) => String(r.id));
const oct = readSegment(kv, 'meals', '2026-07').rows.map((r) => String(r.id));
check('23:59 on Jun 30 local files under June', sept.includes('m-edge') && !oct.includes('m-edge'));
check('every segment row belongs to its month', listSegments(kv, 'meals').every((mo) => readSegment(kv, 'meals', mo).rows.every((r) => dayKey(String(r.eatenAt)).slice(0, 7) === mo)));
check('date-only measuredAt keys to its own day', dayKey('2026-03-01') === '2026-03-01');
check('month list is sorted', JSON.stringify(listSegments(kv, 'entries')) === JSON.stringify([...listSegments(kv, 'entries')].sort()));
check('ranged read respects bounds', rehydrateRange(kv, 'marks', '2026-07-01', '2026-07-31').every((r) => String(r.day).startsWith('2026-07')) && rehydrateRange(kv, 'marks', '2026-07-01', '2026-07-31').length === 31);

// Idempotent and interrupt-safe
const snap = JSON.stringify(readAll(kv));
compactAll(kv, cutoff);
check('second compaction changes nothing', JSON.stringify(readAll(kv)) === snap);
const crash = memoryKV(fixture(4).seed);
migrateKV(crash, AT);
const preTrim = JSON.stringify(readJSON(crash, 'vl-nutrition'));
compactKind(crash, 'meals', cutoff);
crash.set('vl-nutrition', preTrim);
compactKind(crash, 'meals', cutoff);
const crashMeals = ids([...hot(crash, 'vl-nutrition', 'meals'), ...rehydrateRange(crash, 'meals', null)]);
check('segments written but live row not trimmed: rerun gives no doubles', JSON.stringify(crashMeals) === JSON.stringify(beforeMeals));

// Edit in place
const target = rehydrateRange(kv, 'meals', null).find((m) => m.id === 'm-200');
const r1 = mutateArchived(kv, 'meals', (m) => m.id === 'm-200', (m) => ({ ...m, name: 'Edited', updatedAt: AT }), cutoff);
const month200 = dayKey(String(target?.eatenAt)).slice(0, 7);
check('edit found one row', r1.found === 1 && r1.toHot.length === 0);
check('edit stays in its month', readSegment(kv, 'meals', month200).rows.some((m) => m.id === 'm-200' && m.name === 'Edited'));

// Move to another archived month
const r2 = mutateArchived(kv, 'meals', (m) => m.id === 'm-200', (m) => ({ ...m, eatenAt: new Date(2026, 0, 15, 12).toISOString() }), cutoff);
check('move found one row', r2.found === 1);
check('moved row left its old month', !readSegment(kv, 'meals', month200).rows.some((m) => m.id === 'm-200'));
check('moved row is in January', readSegment(kv, 'meals', '2026-01').rows.some((m) => m.id === 'm-200'));
check('move made no copy', rehydrateRange(kv, 'meals', null).filter((m) => m.id === 'm-200').length === 1);

// Move into the live window
const r3 = mutateArchived(kv, 'meals', (m) => m.id === 'm-200', (m) => ({ ...m, eatenAt: new Date(NOW).toISOString() }), cutoff);
check('a row dated into the window is handed back', r3.toHot.length === 1 && r3.toHot[0].id === 'm-200');
check('and leaves the archive', !rehydrateRange(kv, 'meals', null).some((m) => m.id === 'm-200'));

// Delete
const r4 = mutateArchived(kv, 'marks', (m) => m.day === '2026-07-04', () => null, cutoff);
check('delete removes the mark', r4.found === 1 && !rehydrateRange(kv, 'marks', '2026-07-04', '2026-07-04').length);
writeSegment(kv, { v: 1, kind: 'marks', month: '1999-01', rows: [] });
check('an empty segment is not stored', kv.get(segmentKey('marks', '1999-01')) === null);

// Export/import parity
const exported = { app: 'vital-baselines', version: 3, schemaVersion: SCHEMA_VERSION, exportedAt: AT, stores: readAll(kv) };
const round = JSON.parse(JSON.stringify(exported)) as typeof exported;
const other = memoryKV();
writeAll(other, migrateRestored(round, AT), 'replace');
check('export then import gives identical data', JSON.stringify(readAll(other)) === JSON.stringify(readAll(kv)));
check('the export holds the segments', Object.keys(exported.stores).some((k) => k.startsWith('vl-arc:')));

console.log(`check-archive: ${passes} passed, ${failures} failed (TZ=${process.env.TZ ?? 'system'})`);
if (failures > 0) process.exit(1);
