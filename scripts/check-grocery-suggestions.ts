/**
 * Checks for grocery unit consolidation and the deterministic suggestions filter.
 * Run with: bun scripts/check-grocery-suggestions.ts. Every fixture is hand-written.
 */
import { aisleOf, consolidate, groceryCSV, groceryFromIngredients, groceryLine, groceryText, nameKey } from '../src/features/nutrition/utils/cook/grocery';
import { bestUnit, familyOf, kitchenNumber, toBase, unitKey } from '../src/features/nutrition/utils/cook/units';
import { noRoomReason, roomFor, suggest } from '../src/features/nutrition/utils/cook/suggest';
import type { GroceryItem, SuggestionCandidate } from '../src/features/nutrition/types/cookbook';
import type { Nutrients, Targets } from '../src/features/nutrition/types/nutrition';
import { assignLanes, badgeSpan, badgeWidth, pillLabel } from '../src/features/trends/utils/marker-lanes';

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
const near = (a: number | undefined, b: number) => a !== undefined && Math.abs(a - b) < 0.01;
type L = { name: string; quantity?: number; unit?: string; sourceLabel?: string };
const merge = (lines: L[]) => consolidate(lines.map((l) => ({ ...l })));

// Units
check('unitKey Tbsp', unitKey('Tbsp') === 'tbsp' && unitKey('T') === 'tbsp' && unitKey('tablespoons') === 'tbsp', J([unitKey('Tbsp'), unitKey('T'), unitKey('tablespoons')]));
check('unitKey grams', unitKey('grams') === 'g' && unitKey('Kg') === 'kg');
check('families', familyOf('g') === 'metricMass' && familyOf('lb') === 'usMass' && familyOf('ml') === 'metricVolume' && familyOf('cup') === 'usVolume' && familyOf(undefined) === 'count' && familyOf('clove') === 'count');
check('toBase kg', toBase(1.5, 'kg') === 1500 && toBase(1, 'lb') === 16 && toBase(1, 'cup') === 48 && toBase(1, 'tbsp') === 3);
check('bestUnit kg', J(bestUnit(1500, 'metricMass')) === J({ quantity: 1.5, unit: 'kg' }), J(bestUnit(1500, 'metricMass')));
check('bestUnit g', J(bestUnit(250, 'metricMass')) === J({ quantity: 250, unit: 'g' }));
check('bestUnit lb', J(bestUnit(24, 'usMass')) === J({ quantity: 1.5, unit: 'lb' }), J(bestUnit(24, 'usMass')));
check('bestUnit L', J(bestUnit(1250, 'metricVolume')) === J({ quantity: 1.25, unit: 'L' }), J(bestUnit(1250, 'metricVolume')));
check('bestUnit cup', J(bestUnit(72, 'usVolume')) === J({ quantity: 1.5, unit: 'cup' }), J(bestUnit(72, 'usVolume')));
check('bestUnit tbsp', J(bestUnit(6, 'usVolume')) === J({ quantity: 2, unit: 'tbsp' }), J(bestUnit(6, 'usVolume')));
check('bestUnit tsp', J(bestUnit(2, 'usVolume')) === J({ quantity: 2, unit: 'tsp' }), J(bestUnit(2, 'usVolume')));
check('kitchenNumber', kitchenNumber(1.5) === '1 1/2' && kitchenNumber(0.25) === '1/4' && kitchenNumber(2) === '2' && kitchenNumber(1.37) === '1.37', J([kitchenNumber(1.5), kitchenNumber(0.25), kitchenNumber(1.37)]));

// Names
check('nameKey plural + prep', nameKey('Garlic cloves, minced') === nameKey('garlic clove'), J([nameKey('Garlic cloves, minced'), nameKey('garlic clove')]));
check('nameKey parens', nameKey('Tomatoes (ripe)') === nameKey('tomato'));
check('nameKey keeps different foods apart', nameKey('green onion') !== nameKey('onion'));

// Consolidation
const kg = merge([{ name: 'chicken breast', quantity: 500, unit: 'g' }, { name: 'Chicken breasts', quantity: 1, unit: 'kg' }]);
check('500 g + 1 kg → 1.5 kg', kg.length === 1 && near(kg[0].quantity, 1.5) && kg[0].unit === 'kg', J(kg));
check('keeps first name', kg[0]?.name === 'chicken breast');
const eggs = merge([{ name: 'eggs', quantity: 2 }, { name: 'egg', quantity: 3 }]);
check('2 eggs + 3 eggs → 5', eggs.length === 1 && eggs[0].quantity === 5 && eggs[0].unit === undefined, J(eggs));
const oats = merge([{ name: 'rolled oats', quantity: 1, unit: 'cup' }, { name: 'rolled oats', quantity: 100, unit: 'g' }]);
check('cup and g oats stay apart', oats.length === 2, J(oats));
const spoons = merge([{ name: 'olive oil', quantity: 1, unit: 'tbsp' }, { name: 'olive oil', quantity: 3, unit: 'tsp' }]);
check('1 tbsp + 3 tsp → 2 tbsp', spoons.length === 1 && near(spoons[0].quantity, 2) && spoons[0].unit === 'tbsp', J(spoons));
const cups = merge([{ name: 'milk', quantity: 1, unit: 'cup' }, { name: 'milk', quantity: 0.5, unit: 'cup' }]);
check('same unit summed as written', cups.length === 1 && cups[0].quantity === 1.5 && cups[0].unit === 'cup', J(cups));
const metricImperial = merge([{ name: 'ground beef', quantity: 1, unit: 'lb' }, { name: 'ground beef', quantity: 450, unit: 'g' }]);
check('lb and g stay apart', metricImperial.length === 2, J(metricImperial));
const lbs = merge([{ name: 'ground beef', quantity: 8, unit: 'oz' }, { name: 'ground beef', quantity: 1, unit: 'lb' }]);
check('8 oz + 1 lb → 1.5 lb', lbs.length === 1 && near(lbs[0].quantity, 1.5) && lbs[0].unit === 'lb', J(lbs));
const ml = merge([{ name: 'stock', quantity: 750, unit: 'ml' }, { name: 'stock', quantity: 0.5, unit: 'l' }]);
check('750 ml + 0.5 L → 1.25 L', ml.length === 1 && near(ml[0].quantity, 1.25) && ml[0].unit === 'L', J(ml));
const cans = merge([{ name: 'black beans', quantity: 1, unit: 'can' }, { name: 'black beans', quantity: 2, unit: 'cans' }]);
check('cans combine', cans.length === 1 && cans[0].quantity === 3, J(cans));
const canVsCount = merge([{ name: 'tomatoes', quantity: 1, unit: 'can' }, { name: 'tomatoes', quantity: 4 }]);
check('can and loose count stay apart', canVsCount.length === 2, J(canVsCount));
const noQty = merge([{ name: 'salt' }, { name: 'Salt' }]);
check('no-quantity lines dedupe', noQty.length === 1 && noQty[0].quantity === undefined, J(noQty));
const mixedQty = merge([{ name: 'cilantro' }, { name: 'cilantro', quantity: 1, unit: 'bunch' }]);
check('no quantity merges with bunch?', mixedQty.length <= 2, J(mixedQty));
const sources = merge([{ name: 'eggs', quantity: 2, sourceLabel: 'Seed Muffins' }, { name: 'eggs', quantity: 2, sourceLabel: 'Seed Shakshuka' }]);
check('source labels joined', sources[0]?.sourceLabel?.includes('Seed Muffins') === true && sources[0]?.sourceLabel?.includes('Seed Shakshuka') === true, J(sources));
const order = merge([{ name: 'a', quantity: 1 }, { name: 'b', quantity: 1 }, { name: 'a', quantity: 1 }]);
check('first-seen order kept', order.map((l) => l.name).join('') === 'ab', J(order));

// From recipes
const fromRecipe = groceryFromIngredients([{ name: 'rolled oats', amount: 1, unit: 'cup' }, { name: 'eggs', amount: 3 }, { name: 'salt' }], 2, 'Seed Oats');
check('recipe ×2', fromRecipe[0]?.quantity === 2 && fromRecipe[1]?.quantity === 6 && fromRecipe[2]?.quantity === undefined, J(fromRecipe));
check('recipe source label', fromRecipe.every((g) => g.sourceLabel === 'Seed Oats'));
check('aisle produce', aisleOf('baby spinach') === 'Produce' && aisleOf('Chicken thighs') === 'Meat & seafood' && aisleOf('cheddar cheese') === 'Dairy & eggs', J([aisleOf('baby spinach'), aisleOf('Chicken thighs'), aisleOf('cheddar cheese')]));
check('aisle spices first', aisleOf('ground black pepper') === 'Spices' && aisleOf('garlic powder') === 'Spices', J([aisleOf('ground black pepper'), aisleOf('garlic powder')]));
check('aisle bell pepper produce', aisleOf('red bell pepper') === 'Produce', aisleOf('red bell pepper'));
check('aisle broth pantry', aisleOf('chicken broth') === 'Pantry' && aisleOf('pepper') === 'Spices');
check('groceryLine', groceryLine({ name: 'rolled oats', quantity: 1.5, unit: 'cup' }) === '1 1/2 cups rolled oats' && groceryLine({ name: 'salt' }) === 'salt', J([groceryLine({ name: 'rolled oats', quantity: 1.5, unit: 'cup' })]));
const items: GroceryItem[] = [
  { id: 'seed-g1', profileID: 'p', name: 'spinach', quantity: 2, unit: 'cup', aisle: 'Produce', checked: false, createdAt: '', updatedAt: '' },
  { id: 'seed-g2', profileID: 'p', name: 'eggs', quantity: 12, aisle: 'Dairy & eggs', checked: true, createdAt: '', updatedAt: '' },
];
const txt = groceryText(items, 'text');
const mdText = groceryText(items, 'markdown');
check('text share', txt.includes('2 cups spinach') && txt.includes('Produce') && !txt.includes('- [ ]'), txt);
check('markdown share', mdText.includes('- [ ] 2 cups spinach') && mdText.includes('- [x] 12 eggs') && mdText.startsWith('# Grocery list'), mdText);
const csv = groceryCSV(items);
const csvLines = csv.split('\n');
check('csv header', csvLines[0] === 'aisle,item,quantity,unit,checked,source', csvLines[0]);
check('csv row in aisle order', csvLines[1] === 'Produce,spinach,2,cup,no,' && csvLines[2] === 'Dairy & eggs,eggs,12,,yes,', J(csvLines));
check('csv quotes a comma in a name', groceryCSV([{ ...items[0], name: 'spinach, baby' }]).split('\n')[1] === 'Produce,"spinach, baby",2,cup,no,', groceryCSV([{ ...items[0], name: 'spinach, baby' }]));

// Suggestions
const Z: Nutrients = { calories: 0, protein: 0, carbs: 0, fat: 0, fiberSoluble: 0, fiberInsoluble: 0, micros: {} };
const N = (p: Partial<Nutrients>): Nutrients => ({ ...Z, ...p, micros: { ...(p.micros ?? {}) } });
const net = (n: Nutrients) => Math.max(0, n.carbs - n.fiberSoluble - n.fiberInsoluble);
const targets: Targets = { calories: 2000, protein: 150, netCarbs: 50, fat: 80, fiber: 30, micros: { sodium: 2300 }, upper: { calories: 2100, sat_fat: 20 } };
const eaten = N({ calories: 1580, protein: 115, carbs: 30, fat: 50, micros: { sodium: 1900, sat_fat: 12 } });
const room = roomFor(eaten, targets, net);
check('room calories uses ceiling', room.calories === 520, J(room));
check('room protein left', room.protein === 35);
check('room net carbs left', room.netCarbs === 20);
check('room ceilings', room.ceilings.sat_fat === 8 && room.ceilings.sodium === 400, J(room.ceilings));
const cand = (id: string, name: string, n: Partial<Nutrients>, extra: Partial<SuggestionCandidate> = {}): SuggestionCandidate => ({ id, source: 'library', name, nutrients: N(n), groups: [], slotUses: 0, ...extra });
const cands = [
  cand('seed-1', 'Seed chicken breast', { calories: 280, protein: 52, fat: 6 }, { groups: ['protein'] }),
  cand('seed-2', 'Seed pizza slice', { calories: 600, protein: 25, carbs: 70, fat: 25 }),
  cand('seed-3', 'Seed rice bowl', { calories: 400, protein: 20, carbs: 60, fiberInsoluble: 2 }),
  cand('seed-4', 'Seed deli turkey', { calories: 150, protein: 24, micros: { sodium: 900 } }),
  cand('seed-5', 'Seed ribeye', { calories: 500, protein: 40, fat: 38, micros: { sat_fat: 16 } }),
  cand('seed-6', 'Seed greek yogurt', { calories: 130, protein: 22, carbs: 8 }, { source: 'cookbook', groups: ['breakfast'] }),
  cand('seed-7', 'Seed egg whites', { calories: 130, protein: 22, carbs: 2 }, { slotUses: 3 }),
];
const out = suggest(cands, room, { netCarbs: net });
const ids = out.map((s) => s.candidate.id);
check('over calories filtered', !ids.includes('seed-2'), J(ids));
check('over net carbs filtered', !ids.includes('seed-3'), J(ids));
check('over sodium filtered', !ids.includes('seed-4'), J(ids));
check('over sat fat ceiling filtered', !ids.includes('seed-5'), J(ids));
check('fits kept', ids.length === 3 && ids[0] === 'seed-1', J(ids));
check('slot use breaks tie', ids.indexOf('seed-7') < ids.indexOf('seed-6'), J(ids));
check('reason factual', out[0]?.reason.startsWith('Fits remaining 520 kcal and 35 g protein') === true, out[0]?.reason);
check('reason names ceilings', out[0]?.reason.includes('ceiling') === true, out[0]?.reason);
check('detail', out[0]?.detail === '280 kcal · 52 g protein · 0 g net carbs · 6 g fat', out[0]?.detail);
check('deterministic', J(suggest([...cands].reverse(), room, { netCarbs: net }).map((s) => s.candidate.id)) === J(ids));
check('source filter', suggest(cands, room, { netCarbs: net, source: 'cookbook' }).map((s) => s.candidate.id).join() === 'seed-6');
check('group filter', suggest(cands, room, { netCarbs: net, group: 'Protein' }).map((s) => s.candidate.id).join() === 'seed-1');
check('limit', suggest(cands, room, { netCarbs: net, limit: 1 }).length === 1);
const full = roomFor(N({ calories: 2150, protein: 160 }), targets, net);
check('no room reason', noRoomReason(full) !== undefined && suggest(cands, full, { netCarbs: net }).length === 0, J(full));
check('room reason undefined when room', noRoomReason(room) === undefined);
const none = roomFor(Z, { calories: 0, protein: 0, netCarbs: 0, fat: 0, fiber: 0, micros: {} }, net);
const unranked = suggest(cands, none, { netCarbs: net });
check('no targets keeps all, sorted by protein', unranked.length === cands.length && unranked[0].candidate.id === 'seed-1', J(unranked.map((s) => s.candidate.id)));
check('no targets reason', unranked[0]?.reason === 'No daily targets set, so this is sorted by protein', unranked[0]?.reason);

// Chart marker badges: lanes never overlap, a 4th crowded badge returns -1 to be folded in.
{
  const W = 360;
  const spans = [40, 60, 80, 100, 300].map((at) => badgeSpan(at, badgeWidth('Metformin start'), W));
  const lanes = assignLanes(spans);
  check('lanes first three stacked', J(lanes.slice(0, 3)) === '[0,1,2]', J(lanes));
  check('lanes fourth folded', lanes[3] === -1, J(lanes));
  check('lanes far badge reuses row 0', lanes[4] === 0, J(lanes));
  const placed = spans.map((sp, i) => ({ sp, lane: lanes[i] })).filter((p) => p.lane >= 0);
  const clash = placed.some((a, i) => placed.some((b, j) => j > i && a.lane === b.lane && a.sp[0] < b.sp[1] && b.sp[0] < a.sp[1]));
  check('lanes no overlap in a row', !clash, J(placed));
  const right = badgeSpan(350, 100, W);
  check('right-half badge stays on chart', right[1] <= W && right[0] >= 0, J(right));
  check('pill label extra', pillLabel('A1C', 2) === 'A1C +2' && pillLabel('A1C', 0) === 'A1C');
}

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
