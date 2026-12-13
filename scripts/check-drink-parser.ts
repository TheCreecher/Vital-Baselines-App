/**
 * Fixture checks for the Drinks Tracker: volume, ABV and kind reading, multi-drink splitting,
 * token stripping and combining. Run with: bun scripts/check-drink-parser.ts
 * Every fixture is hand-written; none is copied from a product label.
 */
import { buildAliasIndex } from '../src/features/nutrition/utils/parse/aliases';
import { assemble, initialReview } from '../src/features/nutrition/utils/parse/parse-result';
import { parseText } from '../src/features/nutrition/utils/parse/parse-text';
import { splitItems } from '../src/features/nutrition/utils/parse/split-items';
import { alcoholGrams, combineDrinks, drinkIndex, guessKind, parseABV, parseDrinkExtras, parseVolumeOz, stripDrinkTokens, waterPortion } from '../src/features/nutrition/utils/drinks';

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
const near = (a: number | undefined, b: number, tol = 0.05) => a !== undefined && Math.abs(a - b) <= tol;

const food = buildAliasIndex();
const index = drinkIndex(food);

// Volume
const vols: [string, number | undefined][] = [
  ['12 fl oz', 12],
  ['12 fl. oz. (355 mL)', 12],
  ['355 mL', 12],
  ['500ml', 16.91],
  ['1 L', 33.81],
  ['1.5 liters', 50.72],
  ['33 cl', 11.16],
  ['16 oz', 16],
  ['2 cups', 16],
  ['fl oz 20', 20],
  ['Volume (mL) 473', 15.99],
  ['Calories 140', undefined],
  ['Sodium 45 mg', undefined],
];
for (const [t, want] of vols) {
  const got = parseVolumeOz(t);
  check(`volume "${t}"`, want === undefined ? got === undefined : near(got, want), `got ${got}`);
}

// ABV
const abvs: [string, number | undefined][] = [
  ['5% ABV', 5],
  ['4.2% alc/vol', 4.2],
  ['ALC. 13.5% BY VOL.', 13.5],
  ['Alc 40% vol', 40],
  ['ABV: 6.8%', 6.8],
  ['abv 7', 7],
  ['100% juice', undefined],
  ['Calcium 10%', undefined],
];
for (const [t, want] of abvs) {
  const got = parseABV(t);
  check(`abv "${t}"`, got === want, `got ${got}`);
}

// Kind guesses
const kinds: [string, ReturnType<typeof guessKind>][] = [
  ['Water', 'water'],
  ['Tap water', 'water'],
  ['Sparkling water', 'sparkling'],
  ['Lime seltzer', 'sparkling'],
  ['Hard seltzer', 'alcohol'],
  ['Tonic water', 'mixer'],
  ['Flavored water, berry', 'flavored_water'],
  ['Electrolyte drink mix in water', 'water_based'],
  ['Cold brew coffee', 'coffee_tea'],
  ['Green tea', 'coffee_tea'],
  ['Mountain Dew Zero', 'soda'],
  ['Dr Pepper Zero', 'soda'],
  ['Sports drink, lemon-lime', 'sports_energy'],
  ['Energy drink', 'sports_energy'],
  ['Orange juice', 'juice'],
  ['IPA', 'alcohol'],
  ['Red wine', 'alcohol'],
  ['Whole milk', 'other'],
];
for (const [n, want] of kinds) check(`kind "${n}"`, guessKind(n) === want, `got ${guessKind(n)}`);
check('abv forces alcohol', guessKind('House special', 5) === 'alcohol');

// Extras from a block
const ex = parseDrinkExtras('Lager', 'Serving size 12 fl oz (355 mL)\nCalories 150\n5% ABV');
check('extras volume', near(ex.volumeOz, 12), `got ${ex.volumeOz}`);
check('extras abv', ex.abv === 5);
check('extras kind', ex.kind === 'alcohol');

// Stripping
const stripped = stripDrinkTokens('12 fl oz, 140 kcal, 39 g sugar');
check('strip volume keeps nutrients', !/fl oz/.test(stripped) && /140 kcal/.test(stripped) && /39 g sugar/.test(stripped), stripped);
check('strip keeps serving line', /12 fl oz/.test(stripDrinkTokens('Serving size 12 fl oz (355 mL)')));
check('strip drops unit-first table cells', stripDrinkTokens('fl oz 12\nCalories 140') === 'Calories 140', stripDrinkTokens('fl oz 12\nCalories 140'));
check('strip abv', !/ABV/i.test(stripDrinkTokens('5% ABV, 150 kcal')));

// Multi-drink pastes
interface Case {
  label: string;
  text: string;
  names: string[];
  totals?: number;
  volumes?: (number | undefined)[];
  calories?: number[];
}
const cases: Case[] = [
  {
    label: 'one line per drink',
    text: 'Water: 16 fl oz\nSparkling water: 12 fl oz, 0 kcal\nCola: 12 fl oz, 140 kcal, 39 g sugar, 45 mg sodium, 34 mg caffeine\nTotal: 40 fl oz, 140 kcal',
    names: ['Water', 'Sparkling water', 'Cola'],
    totals: 1,
    volumes: [16, 12, 12],
    calories: [0, 0, 140],
  },
  {
    label: 'name + value blocks',
    text: 'Cold brew coffee\n16 fl oz\nCalories 5\nCaffeine 200 mg\n\nOrange juice\n8 fl oz\nCalories 110\nTotal sugars 22 g\nPotassium 450 mg',
    names: ['Cold brew coffee', 'Orange juice'],
    volumes: [16, 8],
    calories: [5, 110],
  },
  {
    label: 'table with a volume column',
    text: 'Drink | fl oz | Calories | Sugar | Caffeine\nGreen tea | 12 | 0 | 0 | 30 mg\nSports drink | 20 | 140 | 34 | 0\nTotal | 32 | 140 | 34 | 30',
    names: ['Green tea', 'Sports drink'],
    totals: 1,
    volumes: [12, 20],
    calories: [0, 140],
  },
  {
    label: 'mL lines with ABV',
    text: 'Lager - 355 mL, 150 kcal, 13 g carbs, 5% ABV\nRed wine - 150 mL, 125 kcal, 4 g carbs, 13% ABV',
    names: ['Lager', 'Red wine'],
    volumes: [12, 5.07],
    calories: [150, 125],
  },
];
for (const c of cases) {
  const split = splitItems(c.text, index, { volume: true });
  check(`${c.label}: count`, split.items.length === c.names.length, `got ${split.items.map((i) => i.name).join(' | ')}`);
  split.items.forEach((it, i) => {
    check(`${c.label}: name ${i}`, it.name === c.names[i], `got "${it.name}"`);
    const ex2 = parseDrinkExtras(it.name, it.text);
    const wantV = c.volumes?.[i];
    if (wantV !== undefined) check(`${c.label}: volume ${i}`, near(ex2.volumeOz, wantV), `got ${ex2.volumeOz} from "${it.text}"`);
    const result = parseText(stripDrinkTokens(it.text), index);
    const out = assemble(result, initialReview(result), [], index.targets);
    const wantC = c.calories?.[i];
    if (wantC !== undefined) check(`${c.label}: calories ${i}`, Math.round(out.nutrients.calories) === wantC, `got ${out.nutrients.calories}`);
    check(`${c.label}: nothing unmatched ${i}`, result.unmatched.length === 0, result.unmatched.map((u) => u.line).join(' | '));
  });
  if (c.totals !== undefined) check(`${c.label}: totals skipped`, split.totals.length === c.totals, `got ${split.totals.length}`);
}

// Caffeine reads as its own metric
{
  const r = parseText('Calories 10\nCaffeine 80 mg', index);
  const out = assemble(r, initialReview(r), [], index.targets);
  check('caffeine metric', out.nutrients.micros.caffeine === 80, JSON.stringify(out.nutrients.micros));
}

// A single drink label stays one item
check('single label not split', splitItems('Nutrition Facts\nServing size 12 fl oz (355 mL)\nCalories 140\nTotal Sugars 39g\nSodium 45mg', index, { volume: true }).items.length === 0);
// Food behavior unchanged without the option
check('food split unchanged', splitItems('Water: 16 fl oz\nCoffee: 12 fl oz', food).items.length === 0);

// Combining and alcohol
check('alcohol grams', near(alcoholGrams(12, 5), 14, 0.1), `got ${alcoholGrams(12, 5)}`);
const combo = combineDrinks([
  { kind: 'water', volumeOz: 16, waterBased: true },
  { kind: 'soda', volumeOz: 12, waterBased: false },
]);
check('combine volume', combo.volumeOz === 28);
check('combine water part', waterPortion(combo) === 16, JSON.stringify(combo));
check('combine kind', combo.kind === 'other');
const allWater = combineDrinks([
  { kind: 'water', volumeOz: 8, waterBased: true },
  { kind: 'water', volumeOz: 8, waterBased: true },
]);
check('combine all water', allWater.waterBased && waterPortion(allWater) === 16 && allWater.kind === 'water');

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
