/**
 * Checks for the shared variant → canonical table and the places that read it.
 * Run with: bun scripts/check-text-equivalents.ts
 */
import { consolidate, groceryLine } from '../src/features/nutrition/utils/cook/grocery';
import { ingredientText } from '../src/features/nutrition/utils/cook/scale-recipe';
import { parsePlanCSV } from '../src/features/nutrition/utils/cook/plan-import';
import { parseRecipeCSV } from '../src/features/nutrition/utils/cook/recipe-import';
import { readNutritionObject, readNutritionText } from '../src/features/nutrition/utils/cook/read-nutrition';
import { unitFor, unitKey, countUnit } from '../src/features/nutrition/utils/cook/units';
import { buildAliasIndex, findLabels } from '../src/features/nutrition/utils/parse/aliases';
import { assemble, initialReview } from '../src/features/nutrition/utils/parse/parse-result';
import { parseText } from '../src/features/nutrition/utils/parse/parse-text';
import { splitItems } from '../src/features/nutrition/utils/parse/split-items';
import { canonicalNutrient, canonicalUnit, normalizeTerm, nutrientHeader, unitForQuantity } from '../src/lib/text-equivalents';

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
const index = buildAliasIndex();

// Normalizing
check('normalize fl oz', ['fl. oz.', 'fl-oz', 'fl oz', 'FL OZ', 'Fl./Oz'].every((v) => normalizeTerm(v) === 'fl oz'), J(['fl. oz.', 'fl-oz'].map(normalizeTerm)));
check('normalize sat. fat', normalizeTerm('Sat. Fat') === 'sat fat');

// Nutrient table
const nut: [string, string][] = [
  ['cal', 'calories'], ['cals', 'calories'], ['kcal', 'calories'], ['kcals', 'calories'], ['Kilocalories', 'calories'], ['Calorie', 'calories'], ['calories', 'calories'],
  ['prot', 'protein'], ['pro', 'protein'], ['Proteins', 'protein'],
  ['carb', 'carbs'], ['Carbs', 'carbs'], ['carbohydrate', 'carbs'], ['Total Carbohydrates', 'carbs'], ['total carb', 'carbs'],
  ['net carbs', 'net_carbs'], ['Net Carbohydrate', 'net_carbs'], ['net-carbs', 'net_carbs'],
  ['fat', 'fat'], ['Total Fats', 'fat'],
  ['sat fat', 'sat_fat'], ['Sat. Fat', 'sat_fat'], ['saturated', 'sat_fat'], ['Saturated Fat', 'sat_fat'], ['saturated fats', 'sat_fat'],
  ['chol', 'cholesterol'], ['sod', 'sodium'], ['pot', 'potassium'], ['calc', 'calcium'], ['fe', 'iron'], ['Fe', 'iron'],
  ['fib', 'fiberTotal'], ['fibre', 'fiberTotal'], ['fiber', 'fiberTotal'],
  ['sug', 'total_sugar'], ['sugars', 'total_sugar'], ['Total Sugars', 'total_sugar'], ['added sugar', 'added_sugar'], ['Added Sugars', 'added_sugar'],
];
for (const [v, want] of nut) check(`nutrient ${v}`, canonicalNutrient(v) === want, String(canonicalNutrient(v)));
check('nutrient unknown', canonicalNutrient('vibes') === undefined);

// Unit table
const units: [string, string][] = [
  ['g', 'g'], ['gram', 'g'], ['Grams', 'g'], ['kg', 'kg'], ['kilograms', 'kg'], ['oz', 'oz'], ['ounce', 'oz'], ['Ounces', 'oz'], ['lb', 'lb'], ['lbs', 'lb'], ['pounds', 'lb'],
  ['ml', 'ml'], ['milliliters', 'ml'], ['l', 'l'], ['liter', 'l'], ['litres', 'l'],
  ['tsp', 'tsp'], ['tsps', 'tsp'], ['teaspoons', 'tsp'], ['tbsp', 'tbsp'], ['tbsps', 'tbsp'], ['tblsp', 'tbsp'], ['Tablespoon', 'tbsp'], ['tablespoons', 'tbsp'],
  ['cup', 'cup'], ['cups', 'cup'], ['fl oz', 'floz'], ['fl. oz.', 'floz'], ['fl-oz', 'floz'], ['fluid ounces', 'floz'],
  ['pt', 'pint'], ['pints', 'pint'], ['qt', 'quart'], ['quarts', 'quart'], ['gal', 'gallon'], ['gallons', 'gallon'],
  ['can', 'can'], ['cans', 'can'], ['pkg', 'package'], ['pack', 'package'], ['packages', 'package'],
  ['slice', 'slice'], ['slices', 'slice'], ['pc', 'piece'], ['pcs', 'piece'], ['pieces', 'piece'], ['serving', 'serving'], ['servings', 'serving'],
];
for (const [v, want] of units) check(`unit ${v}`, canonicalUnit(v) === want, String(canonicalUnit(v)));

// Singular / plural display
const disp: [string, number, string][] = [
  ['can', 1, 'can'], ['cans', 1, 'can'], ['can', 2, 'cans'], ['cup', 1, 'cup'], ['cups', 2, 'cups'], ['cup', 0.5, 'cup'],
  ['tbsp', 3, 'tbsp'], ['tablespoons', 1, 'tbsp'], ['oz', 2, 'oz'], ['ounces', 8, 'oz'], ['pkg', 2, 'packages'], ['slices', 1, 'slice'],
  ['clove', 3, 'cloves'], ['cloves', 1, 'clove'], ['bunch', 2, 'bunches'], ['large', 2, 'large'],
];
for (const [u, q, want] of disp) check(`display ${q} ${u}`, unitForQuantity(u, q) === want, unitForQuantity(u, q));
check('unitFor L', unitFor('liters', 2) === 'L', unitFor('liters', 2));
check('unitKey tablespoon', unitKey('Tablespoons') === 'tbsp' && unitKey('ounces') === 'oz' && unitKey('fl. oz.') === 'floz', J([unitKey('Tablespoons'), unitKey('ounces'), unitKey('fl. oz.')]));
check('countUnit cans/pkg', countUnit('cans') === 'can' && countUnit('pkg') === countUnit('package'), J([countUnit('cans'), countUnit('pkg')]));

// Grocery consolidation and lines
const merged = consolidate([
  { id: 'seed-a', name: 'black beans', quantity: 1, unit: 'can' },
  { id: 'seed-b', name: 'black beans', quantity: 1, unit: 'cans' },
  { id: 'seed-c', name: 'tortillas', quantity: 1, unit: 'pkg' },
  { id: 'seed-d', name: 'tortillas', quantity: 1, unit: 'package' },
  { id: 'seed-e', name: 'olive oil', quantity: 1, unit: 'tbsp' },
  { id: 'seed-f', name: 'olive oil', quantity: 2, unit: 'tablespoons' },
]);
const lines = merged.map((m) => groceryLine(m));
check('grocery 1 can + 1 cans → 2 cans', lines.includes('2 cans black beans'), J(lines));
check('grocery pkg + package merge', lines.includes('2 packages tortillas'), J(lines));
check('grocery tbsp + tablespoons merge', merged.length === 3 && lines.some((l) => /^3 tbsp olive oil$/.test(l)), J(lines));
check('grocery singular', groceryLine({ name: 'tomatoes', quantity: 1, unit: 'cans' }) === '1 can tomatoes' && groceryLine({ name: 'milk', quantity: 1, unit: 'cups' }) === '1 cup milk');
check('grocery plural', groceryLine({ name: 'milk', quantity: 2, unit: 'cup' }) === '2 cups milk');
check('ingredient 2 cans', ingredientText({ amount: 1, unit: 'can', name: 'chickpeas' }, 2) === '2 cans chickpeas', ingredientText({ amount: 1, unit: 'can', name: 'chickpeas' }, 2));

// Label matching inside text
const labelsOf = (t: string) => findLabels(t, index).map((l) => l.key);
check('label Sat. Fat', parseText('Sat. Fat 3g', index).rows.some((r) => r.key === 'sat_fat' && r.values.serving === 3), J(parseText('Sat. Fat 3g', index).rows));
check('label carbohydrate', parseText('Carbohydrate 30 g', index).rows.some((r) => r.key === 'carbs' && r.values.serving === 30));
check('label kcals', parseText('Energy 250 kcals\nProtein 10 g', index).rows.some((r) => r.key === 'calories' && r.values.serving === 250), J(parseText('Energy 250 kcals', index).rows));
check('short pot next to amount', labelsOf('760mg pot').length === 1, J(labelsOf('760mg pot')));
check('Pot Roast stays a name', labelsOf('Pot Roast').length === 0, J(labelsOf('Pot Roast')));
check('Pro Bar stays a name', labelsOf('Pro Bar').length === 0, J(labelsOf('Pro Bar')));

// Nutrition text readers
const rt = readNutritionText('480 kcals, 7 grams protein, 3g sat. fat, 700 milligrams sodium', index);
check('readNutritionText variants', rt?.calories === 480 && rt?.protein === 7 && rt?.micros.sat_fat === 3 && rt?.micros.sodium === 700, J(rt));
const ro = readNutritionObject({ kcals: 300, 'Sat. Fat (g)': 2, sodium_mg: 400, Carbohydrates: 40, Pro: 12 }, index);
check('readNutritionObject headers', ro?.calories === 300 && ro?.micros.sat_fat === 2 && ro?.micros.sodium === 400 && ro?.carbs === 40 && ro?.protein === 12, J(ro));
check('header Sat. Fat (g)', J(nutrientHeader('Sat. Fat (g)')) === J({ term: 'sat_fat', unit: 'g' }));
check('header sodium_mg', J(nutrientHeader('sodium_mg')) === J({ term: 'sodium', unit: 'mg' }));
check('header satFat camel', nutrientHeader('satFat')?.term === 'sat_fat');

// Importers
const csv = 'title,servings,ingredient,kcals,Sat. Fat (g),sodium_mg,Total Carbohydrates,Prot\nBean chili,4,2 cans black beans,420,3,610,52,22';
const recipes = parseRecipeCSV(csv, index);
const ps = recipes[0]?.perServing;
check('recipe CSV headers', ps?.calories === 420 && ps?.micros.sat_fat === 3 && ps?.micros.sodium === 610 && ps?.carbs === 52 && ps?.protein === 22, J(ps));
const plan = parsePlanCSV('date,slot,item,kcals,Sat. Fat (g),sodium_mg\n2026-12-14,Lunch,Turkey wrap,510,4,880', new Date(2026, 11, 13), index);
const pn = plan[0]?.items[0]?.nutrients;
check('plan CSV headers', pn?.calories === 510 && pn?.micros.sat_fat === 4 && pn?.micros.sodium === 880, J(pn));

// The two McDonald's lines: two foods, own calories, nothing left unmatched, combined 1170 cal · 50 g protein.
const FRIES = "McDonald's Large French Fries (Extra Salt): 480 cal, 7g protein, 65g carbs, 6g fiber, 0g sugar, 23g fat, 3g sat fat, 0mg cholesterol, 700mg sodium, 760mg potassium, 20mg calcium, 1.1mg iron";
const QPC = "McDonald's Double Quarter Pounder w/ Cheese (No Bun, No Salt, Extra Mustard, Add Mayo - 1 burger): 690 cal, 43g protein, 17g carbs, 1g fiber, 8g sugar, 50g fat, 20g sat fat, 160mg cholesterol, 1025mg sodium, 395mg potassium, 200mg calcium, 3.7mg iron";
const split = splitItems(`${FRIES}\n${QPC}`, index);
check('McD split into 2', split.items.length === 2, J(split.items.map((i) => i.name)));
check('McD names keep modifiers', split.items[0]?.name === "McDonald's Large French Fries (Extra Salt)" && split.items[1]?.name === "McDonald's Double Quarter Pounder w/ Cheese (No Bun, No Salt, Extra Mustard, Add Mayo - 1 burger)", J(split.items.map((i) => i.name)));
const parts = split.items.map((i) => {
  const r = parseText(i.text, index);
  return { r, a: assemble(r, initialReview(r), [], index.targets).base };
});
check('McD fries 480 cal', parts[0]?.a.calories === 480, String(parts[0]?.a.calories));
check('McD burger 690 cal', parts[1]?.a.calories === 690, String(parts[1]?.a.calories));
check('McD 0 unmatched', parts.every((p) => p.r.unmatched.length === 0), J(parts.map((p) => p.r.unmatched)));
const totalCal = parts.reduce((s, p) => s + p.a.calories, 0);
const totalPro = parts.reduce((s, p) => s + p.a.protein, 0);
check('McD combined 1170 cal · 50 g protein', totalCal === 1170 && totalPro === 50, `${totalCal} cal · ${totalPro} g`);
check('McD fries micros', parts[0]?.a.micros.sodium === 700 && parts[0]?.a.micros.potassium === 760 && parts[0]?.a.micros.sat_fat === 3, J(parts[0]?.a.micros));
check('McD burger micros', parts[1]?.a.micros.sodium === 1025 && parts[1]?.a.micros.iron === 3.7 && parts[1]?.a.micros.cholesterol === 160, J(parts[1]?.a.micros));
for (const [label, line, cal] of [['fries', FRIES, 480], ['burger', QPC, 690]] as const) {
  const r = parseText(line, index);
  const a = assemble(r, initialReview(r), [], index.targets).base;
  check(`McD ${label} alone`, a.calories === cal && r.unmatched.length === 0, `${a.calories} ${J(r.unmatched)}`);
}

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
