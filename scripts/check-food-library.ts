/**
 * Checks the static food library against the workbook expectations fixture.
 * Run with: bun scripts/check-food-library.ts
 */
import expectations from './fixtures/food-library-expectations.json';
import {
  ALL_FOOD_LIBRARY,
  COFFEE_BREAKFAST_SEED,
  DRINKS_SUPPLEMENTS_SEED,
  FAST_CASUAL_SEED,
  FAST_FOOD_SEED,
  FOOD_LIBRARY,
  MCDONALDS_SEED,
  PERKINS_SEED,
  PIZZA_SEED,
  SIT_DOWN_SEED,
  filterByChain,
  filterByConfidence,
  filterByGroup,
  listChains,
  recipesForProfile,
  searchFoodLibrary,
} from '../src/features/nutrition/data/index';
import type { FoodLibraryItem } from '../src/features/nutrition/data/types';
import { BRAND_ALIASES, brandAliases, findBrand } from '../src/features/nutrition/utils/parse/aliases';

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
const J = (v: unknown) => JSON.stringify(v);

// 1. Module row counts match the fixture exactly.
const moduleCounts: [string, FoodLibraryItem[], number][] = [
  ['everyday', FOOD_LIBRARY, expectations.modules.everyday],
  ['mcdonalds', MCDONALDS_SEED, expectations.modules.mcdonalds],
  ['perkins', PERKINS_SEED, expectations.modules.perkins],
  ['fast-food', FAST_FOOD_SEED, expectations.modules['fast-food']],
  ['fast-casual', FAST_CASUAL_SEED, expectations.modules['fast-casual']],
  ['pizza', PIZZA_SEED, expectations.modules.pizza],
  ['sit-down', SIT_DOWN_SEED, expectations.modules['sit-down']],
  ['coffee-breakfast', COFFEE_BREAKFAST_SEED, expectations.modules['coffee-breakfast']],
  ['drinks-supplements', DRINKS_SUPPLEMENTS_SEED, expectations.modules['drinks-supplements']],
];
for (const [name, rows, want] of moduleCounts) {
  check(`module ${name}: ${want} rows`, rows.length === want, `got ${rows.length}`);
}
check('ALL_FOOD_LIBRARY total', ALL_FOOD_LIBRARY.length === expectations.workbook.total + expectations.modules.everyday, `got ${ALL_FOOD_LIBRARY.length}`);
check('unique ids', new Set(ALL_FOOD_LIBRARY.map((i) => i.id)).size === ALL_FOOD_LIBRARY.length);

// 2. Workbook rows: drinks/food split and confidence flags.
const workbookRows = ALL_FOOD_LIBRARY.filter((i) => !!i.chain);
check('workbook rows total', workbookRows.length === expectations.workbook.total, `got ${workbookRows.length}`);
check('workbook drinks', workbookRows.filter((i) => i.isDrink).length === expectations.workbook.drinks, `got ${workbookRows.filter((i) => i.isDrink).length}`);
check('workbook food', workbookRows.filter((i) => !i.isDrink).length === expectations.workbook.food, `got ${workbookRows.filter((i) => !i.isDrink).length}`);
for (const flag of ['verified', 'needs-review', 'caffeine-override', 'bug-flagged'] as const) {
  const want = expectations.workbook.flags[flag];
  const got = workbookRows.filter((i) => i.sourceConfidence === flag).length;
  check(`workbook flag ${flag}: ${want}`, got === want, `got ${got}`);
  const ids = expectations.flagged[flag];
  const actual = workbookRows.filter((i) => i.sourceConfidence === flag).map((i) => i.id).sort();
  check(`flagged ${flag} ids match fixture`, J(actual) === J([...ids].sort()), `got ${actual.length}, want ${ids.length}`);
}

// 3. No NaN or non-finite numbers anywhere in the library.
const numericFields = (item: FoodLibraryItem): [string, number | undefined][] => [
  ['calories', item.nutrients.calories],
  ['protein', item.nutrients.protein],
  ['carbs', item.nutrients.carbs],
  ['fat', item.nutrients.fat],
  ['fiberSoluble', item.nutrients.fiberSoluble],
  ['fiberInsoluble', item.nutrients.fiberInsoluble],
  ['fiberTotal', item.nutrients.fiberTotal],
  ...Object.entries(item.nutrients.micros),
];
const badNumbers: string[] = [];
for (const item of ALL_FOOD_LIBRARY) {
  for (const [field, value] of numericFields(item)) {
    if (value === undefined) continue;
    if (typeof value !== 'number' || !Number.isFinite(value)) badNumbers.push(`${item.id}.${field}=${String(value)}`);
  }
}
check('zero NaN / non-finite numbers', badNumbers.length === 0, badNumbers.slice(0, 10).join(', '));

// 4. Missing micronutrients stay absent (undefined), never coerced to 0.
const byID = new Map(ALL_FOOD_LIBRARY.map((i) => [i.id, i]));
const missingMicroProblems: string[] = [];
for (const [id, keys] of Object.entries(expectations.missingMicros)) {
  const item = byID.get(id);
  if (!item) {
    missingMicroProblems.push(`${id}: missing item`);
    continue;
  }
  for (const key of keys) {
    if (item.nutrients.micros[key] !== undefined) missingMicroProblems.push(`${id}.${key}=${item.nutrients.micros[key]}`);
  }
}
check('missing micros stay absent', missingMicroProblems.length === 0, missingMicroProblems.slice(0, 10).join(', '));
const microKeySet = new Set<string>(expectations.microKeys);
const strayMicros: string[] = [];
for (const item of workbookRows) {
  for (const key of Object.keys(item.nutrients.micros)) {
    if (!microKeySet.has(key)) strayMicros.push(`${item.id}.${key}`);
  }
}
check('workbook micros only use fixture keys', strayMicros.length === 0, strayMicros.slice(0, 10).join(', '));
const zeroFilled: string[] = [];
for (const [id, keys] of Object.entries(expectations.missingMicros)) {
  const item = byID.get(id);
  if (!item) continue;
  for (const key of keys) if (item.nutrients.micros[key] === 0) zeroFilled.push(`${id}.${key}`);
}
check('missing micros not zero-filled', zeroFilled.length === 0, zeroFilled.slice(0, 10).join(', '));

// 5. Missing macros are recorded as 0 with a note naming them (never silently dropped).
const missingMacroProblems: string[] = [];
for (const [id, macros] of Object.entries(expectations.missingMacros)) {
  const item = byID.get(id);
  if (!item) {
    missingMacroProblems.push(`${id}: missing item`);
    continue;
  }
  for (const macro of macros) {
    const value = item.nutrients[macro as 'protein' | 'carbs' | 'fat'];
    if (value !== 0) missingMacroProblems.push(`${id}.${macro}=${value}`);
    if (!item.notes || !item.notes.includes(macro)) missingMacroProblems.push(`${id}: note does not mention ${macro}`);
  }
  if (item.sourceConfidence !== 'needs-review') missingMacroProblems.push(`${id}: not needs-review`);
}
check('missing macros noted and zeroed', missingMacroProblems.length === 0, missingMacroProblems.slice(0, 10).join(', '));

// 6. Known flagged rows keep their notes.
const bugRows = ALL_FOOD_LIBRARY.filter((i) => i.sourceConfidence === 'bug-flagged');
check('bug-flagged rows keep ALL-ZERO note', bugRows.length === 6 && bugRows.every((i) => !!i.notes && i.notes.includes('ALL-ZERO PDF BUG')), J(bugRows.map((i) => i.id)));
const caffRows = ALL_FOOD_LIBRARY.filter((i) => i.sourceConfidence === 'caffeine-override');
check('caffeine-override rows estimated + noted', caffRows.length === 12 && caffRows.every((i) => i.caffeineEstimated === true && !!i.notes && i.notes.length > 0), J(caffRows.map((i) => i.id)));
const reviewRows = ALL_FOOD_LIBRARY.filter((i) => i.sourceConfidence === 'needs-review');
check('needs-review rows keep notes', reviewRows.length === 171 && reviewRows.every((i) => !!i.notes && i.notes.length > 0), `${reviewRows.filter((i) => !i.notes).length} without notes`);
const verifiedRows = ALL_FOOD_LIBRARY.filter((i) => i.sourceConfidence === 'verified');
check('verified rows count', verifiedRows.length === 156 + 6, `got ${verifiedRows.length}`);

// 7. Chains match the fixture and the brand alias map resolves every one.
const chains = listChains(workbookRows);
check('chains match fixture', J(chains) === J([...expectations.chains].sort()), `got ${chains.length}, want ${expectations.chains.length}`);
const unresolved = expectations.chains.filter((chain) => findBrand(chain) !== chain);
check('BRAND_ALIASES resolves every chain', unresolved.length === 0, unresolved.join(', '));
const lowerUnresolved = expectations.chains.filter((chain) => findBrand(chain.toLowerCase()) !== chain);
check('BRAND_ALIASES resolves lowercase chain names', lowerUnresolved.length === 0, lowerUnresolved.join(', '));
const noAliases = expectations.chains.filter((chain) => brandAliases(chain).length === 0);
check('every chain has at least one alias', noAliases.length === 0, noAliases.join(', '));
check('BRAND_ALIASES values are all fixture chains', Object.values(BRAND_ALIASES).every((v) => expectations.chains.includes(v)), J([...new Set(Object.values(BRAND_ALIASES))].filter((v) => !expectations.chains.includes(v))));
check('findBrand whole-word only', findBrand('subway sandwich') === 'Subway' && findBrand('subwayy') === undefined && findBrand('no chain here') === undefined);
check('findBrand punctuation variants', findBrand("mcdonalds big mac") === "McDonald's" && findBrand('mcd') === "McDonald's" && findBrand('bk whopper') === 'Burger King');

// 8. Drinks & supplements seed is empty (the workbook tab is absent; no invented rows).
check('DRINKS_SUPPLEMENTS_SEED empty', DRINKS_SUPPLEMENTS_SEED.length === 0, `got ${DRINKS_SUPPLEMENTS_SEED.length}`);
check('no energy drinks in seed', filterByGroup(ALL_FOOD_LIBRARY, 'energy-drinks').length === 0);
check('no supplements in seed', filterByGroup(ALL_FOOD_LIBRARY, 'supplements').length === 0);

// 9. Group / chain / confidence / search helpers behave.
check('group food excludes chain rows', filterByGroup(ALL_FOOD_LIBRARY, 'food').length === FOOD_LIBRARY.filter((i) => !i.isDrink).length);
check('group sodas finds soda drinks', filterByGroup(ALL_FOOD_LIBRARY, 'sodas').length > 0 && filterByGroup(ALL_FOOD_LIBRARY, 'sodas').every((i) => i.isDrink));
check('group fast-food count', filterByGroup(ALL_FOOD_LIBRARY, 'fast-food').length === MCDONALDS_SEED.length + FAST_FOOD_SEED.length + FAST_CASUAL_SEED.length + PIZZA_SEED.length);
check('group restaurants count', filterByGroup(ALL_FOOD_LIBRARY, 'restaurants').length === PERKINS_SEED.length + SIT_DOWN_SEED.length + COFFEE_BREAKFAST_SEED.length);
check('group recipes empty (profile-scoped)', filterByGroup(ALL_FOOD_LIBRARY, 'recipes').length === 0);
check('recipesForProfile scopes by profile', recipesForProfile([{ id: 'r1', profileID: 'p1', name: 'B', ingredients: [], servings: 1, createdAt: '', updatedAt: '' }, { id: 'r2', profileID: 'p2', name: 'A', ingredients: [], servings: 1, createdAt: '', updatedAt: '' }, { id: 'r3', profileID: 'p1', name: 'A', ingredients: [], servings: 1, createdAt: '', updatedAt: '' }], 'p1').map((r) => r.id).join(',') === 'r3,r1');
check('filterByChain', filterByChain(ALL_FOOD_LIBRARY, "McDonald's").length === MCDONALDS_SEED.length && filterByChain(ALL_FOOD_LIBRARY, 'all').length === ALL_FOOD_LIBRARY.length);
check('filterByConfidence', filterByConfidence(ALL_FOOD_LIBRARY, 'bug-flagged').length === 6 && filterByConfidence(ALL_FOOD_LIBRARY, 'all').length === ALL_FOOD_LIBRARY.length);
check('search by item', searchFoodLibrary(ALL_FOOD_LIBRARY, 'big mac').some((i) => i.id === 'fl-mcdonalds-big-mac'));
check('search by chain', searchFoodLibrary(ALL_FOOD_LIBRARY, "mcdonald's").every((i) => i.chain === "McDonald's"));
check('search by variant', searchFoodLibrary(ALL_FOOD_LIBRARY, 'grande').every((i) => /grande/i.test(`${i.name} ${i.servingLabel ?? ''}`)));
check('search empty query returns all', searchFoodLibrary(ALL_FOOD_LIBRARY, '   ').length === ALL_FOOD_LIBRARY.length);

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
