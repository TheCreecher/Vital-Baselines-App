/**
 * Nutrition store upgrade to persist version 3: tier snapshot, slot order, preset stamps and
 * categories, and byte-equal preset fields and paste aliases. Run with: bun scripts/check-nutrition-migration.ts
 * Every fixture is hand-written with seed- ids.
 */
import { CATALOG_KEYS, CORE_PRIMARY, defaultTier, LEGACY_PRIMARY } from '../src/features/nutrition/utils/metric-catalog';
import { drinksCategoryID, migrateNutrition, normalizeOrder } from '../src/features/nutrition/utils/nutrition-migrate';
import type { MealSlot, SavedMeal } from '../src/features/nutrition/types/nutrition';

let failures = 0;
let passes = 0;
function check(label: string, ok: boolean, detail = '') {
  if (ok) {
    passes++;
    return;
  }
  failures++;
  console.error(`FAIL ${label}${detail === '' ? '' : `\n     ${detail}`}`);
}

const AT = '2026-12-13T12:00:00.000Z';
const P1 = 'seed-p1';
const P2 = 'seed-p2';
const n = { calories: 200, protein: 10, carbs: 20, fiberSoluble: 1, fiberInsoluble: 2, fat: 8, micros: { sodium: 300 } };
const food: SavedMeal = { id: 'seed-sv1', profileID: P1, name: 'Seed oats', ...n, image: undefined };
const stamped: SavedMeal = { id: 'seed-sv2', profileID: P1, name: 'Seed eggs', ...n, createdAt: '2026-01-02T08:00:00.000Z', updatedAt: '2026-01-03T08:00:00.000Z' };
const drink: SavedMeal = { id: 'seed-sv3', profileID: P2, name: 'Seed cola', ...n, drink: { volumeOz: 12, kind: 'soda', waterBased: false } } as SavedMeal;
const slots: MealSlot[] = [
  { id: 'seed-s3', profileID: P1, name: 'Meal 3', label: '', defaultMinutes: 1080, order: 7 },
  { id: 'seed-s1', profileID: P1, name: 'Meal 1', label: '', defaultMinutes: 480, order: 2 },
  { id: 'seed-s2', profileID: P1, name: 'Meal 2', label: '', defaultMinutes: 780, order: 2 },
  { id: 'seed-s4', profileID: P2, name: 'Meal 1', label: '', defaultMinutes: 480, order: 5 },
];
const aliases = { [P1]: { 'prot.': 'macro:protein', 'na': 'micro:sodium' } };
const v2 = {
  meals: [],
  recipes: [],
  plans: [],
  slots,
  saved: [food, stamped, drink],
  tiers: { [P1]: { 'micro:sodium': 'primary' as const } },
  customMicros: [{ key: 'cmic_seed', label: 'Seed micro', unit: 'mg', profileID: P2 }],
  targets: {},
  pasteAliases: aliases,
};
const before = JSON.stringify(v2);
const out = migrateNutrition(JSON.parse(before), 2, [P1, P2], AT);

// Input untouched
check('input object not mutated', JSON.stringify(v2) === before);

// Tier snapshot: every catalog key explicit, under the old defaults, user picks kept
for (const pid of [P1, P2]) {
  const t = out.tiers?.[pid] ?? {};
  const missing = CATALOG_KEYS.filter((k) => t[k] === undefined);
  check(`${pid}: every catalog key has an explicit tier`, missing.length === 0, missing.join(', '));
  const wrong = CATALOG_KEYS.filter((k) => k !== 'micro:sodium' || pid !== P1).filter((k) => t[k] !== (LEGACY_PRIMARY.has(k) ? 'primary' : 'secondary'));
  check(`${pid}: tiers equal the pre-Phase 2 defaults`, wrong.length === 0, wrong.join(', '));
}
check('a picked tier is kept (sodium Primary)', out.tiers?.[P1]?.['micro:sodium'] === 'primary');
check('custom micro snapshotted as Secondary', out.tiers?.[P2]?.['micro:cmic_seed'] === 'secondary');
check('net carbs stays Primary for an existing profile', out.tiers?.[P1]?.['macro:netCarbs'] === 'primary');

// New defaults are the 6 core plus calories
const newPrimary = CATALOG_KEYS.filter((k) => defaultTier(k) === 'primary').sort();
check('new default Primary is the 6 core plus Calories', JSON.stringify(newPrimary) === JSON.stringify([...CORE_PRIMARY].sort()), newPrimary.join(', '));
check('net carbs defaults to Secondary', defaultTier('macro:netCarbs') === 'secondary');

// Slot order normalized per profile, ties keep stored order
const p1 = (out.slots ?? []).filter((s) => s.profileID === P1).sort((a, b) => a.order - b.order);
check('P1 slot order is 1..3', p1.map((s) => s.order).join() === '1,2,3');
check('P1 slot sequence keeps ties in stored order', p1.map((s) => s.id).join() === 'seed-s1,seed-s2,seed-s3');
check('P2 single slot renumbered to 1', (out.slots ?? []).find((s) => s.id === 'seed-s4')?.order === 1);
check('slot fields other than order unchanged', (out.slots ?? []).every((s) => {
  const o = slots.find((x) => x.id === s.id);
  return o !== undefined && JSON.stringify({ ...o, order: 0 }) === JSON.stringify({ ...s, order: 0 });
}));
check('normalizeOrder is stable on its own output', JSON.stringify(normalizeOrder(out.slots ?? [])) === JSON.stringify(out.slots));

// Presets: stamps, categories, fields byte-equal
const byID = new Map((out.saved ?? []).map((s) => [s.id, s]));
check('preset count unchanged', (out.saved ?? []).length === 3);
check('unstamped preset gets createdAt = updatedAt = run time', byID.get('seed-sv1')?.createdAt === AT && byID.get('seed-sv1')?.updatedAt === AT);
check('stamped preset keeps its stamps', byID.get('seed-sv2')?.createdAt === stamped.createdAt && byID.get('seed-sv2')?.updatedAt === stamped.updatedAt);
check('food preset is uncategorized', JSON.stringify(byID.get('seed-sv1')?.categoryIDs) === '[]');
check('drink preset goes to Drinks', JSON.stringify(byID.get('seed-sv3')?.categoryIDs) === JSON.stringify([drinksCategoryID(P2)]));
for (const orig of [food, stamped, drink]) {
  const got = byID.get(orig.id);
  const strip = (s: SavedMeal | undefined) => {
    if (!s) return '';
    const { createdAt: _c, updatedAt: _u, categoryIDs: _k, ...rest } = s;
    return JSON.stringify(rest);
  };
  check(`${orig.id}: every other field byte-equal`, strip(got) === strip(orig), `${strip(got)}\n     ${strip(orig)}`);
}
check('paste aliases byte-equal', JSON.stringify(out.pasteAliases) === JSON.stringify(aliases));
const drinkCats = (out.categories ?? []).filter((c) => c.name === 'Drinks');
check('one Drinks category per profile', drinkCats.length === 2 && new Set(drinkCats.map((c) => c.profileID)).size === 2);
check('thirdSlotHidden starts empty', JSON.stringify(out.thirdSlotHidden) === '{}');

// Idempotent: running it again (a restored v2 backup over already-upgraded data) changes nothing
const again = migrateNutrition(JSON.parse(JSON.stringify(out)), 2, [P1, P2], '2027-01-01T00:00:00.000Z');
check('second run is a no-op', JSON.stringify(again) === JSON.stringify(out));
check('v3 data passes through untouched', JSON.stringify(migrateNutrition(JSON.parse(JSON.stringify(out)), 3, [P1, P2], AT)) === JSON.stringify(out));

// A v0 backup still upgrades end to end
const v0 = migrateNutrition({ meals: [{ id: 'seed-m1', profileID: P1, slotID: 'seed-s1', name: 'x', eatenAt: '2026-01-01T08:00:00.000Z', ...n }], slots: [], saved: [] }, 0, [P1], AT);
check('v0: meal gets source and stamps', v0.meals?.[0]?.source === 'manual' && v0.meals?.[0]?.createdAt === '2026-01-01T08:00:00.000Z');
check('v0: recipes and plans present', Array.isArray(v0.recipes) && Array.isArray(v0.plans));
check('v0: tiers snapshotted', Object.keys(v0.tiers?.[P1] ?? {}).length === CATALOG_KEYS.length);

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
