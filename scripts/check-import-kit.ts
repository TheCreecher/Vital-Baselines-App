/**
 * Checks for the file and JSON import kit. Run with: bun scripts/check-import-kit.ts
 * Every fixture is hand-written; none is copied from a product or a real export.
 */
import type { ParseResult } from '../src/features/nutrition/types/parse';
import { buildAliasIndex } from '../src/features/nutrition/utils/parse/aliases';
import { parseText } from '../src/features/nutrition/utils/parse/parse-text';
import { splitItems } from '../src/features/nutrition/utils/parse/split-items';
import { fieldLine, formatOf, looksLikeJSON, MAX_IMPORT_CHARS, readImport, rowOf, rowsOfJSON, rowsToText } from '../src/features/import-kit/utils/read-import';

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

const index = buildAliasIndex();
const valueOf = (r: ParseResult, key: string): number | undefined => {
  const row = r.rows.find((x) => x.key === key);
  if (!row) return undefined;
  const v = Object.values(row.values)[0];
  return typeof v === 'number' ? v : undefined;
};

// fieldLine
check('fieldLine calories number', fieldLine('calories', 120) === 'Calories: 120', String(fieldLine('calories', 120)));
check('fieldLine protein adds g', fieldLine('protein', 22) === 'Protein: 22 g', String(fieldLine('protein', 22)));
check('fieldLine camelCase key', fieldLine('totalFat', 9) === 'Total fat: 9 g', String(fieldLine('totalFat', 9)));
check('fieldLine string keeps own unit', fieldLine('sodium', '1.2 g') === 'Sodium: 1.2 g', String(fieldLine('sodium', '1.2 g')));
check('fieldLine unit suffix', fieldLine('sodium_mg', 410) === 'Sodium: 410 mg', String(fieldLine('sodium_mg', 410)));
check('fieldLine unknown suffix key', fieldLine('vitamin_c_mg', 30) === 'Vitamin c: 30 mg', String(fieldLine('vitamin_c_mg', 30)));
check('fieldLine {value, unit}', fieldLine('cholesterol', { value: 85, unit: 'mg' }) === 'Cholesterol: 85 mg', String(fieldLine('cholesterol', { value: 85, unit: 'mg' })));
check('fieldLine skips id', fieldLine('id', 'seed-1') === null);
check('fieldLine skips name', fieldLine('name', 'Oats') === null);
check('fieldLine skips date', fieldLine('eatenAt', '2026-12-01') === null);
check('fieldLine skips free text', fieldLine('flavor', 'vanilla bean') === null);
check('fieldLine skips empty', fieldLine('protein', '') === null);
check('fieldLine skips arrays', fieldLine('protein', [1, 2]) === null);

// rowOf
const egg = rowOf({ id: 'seed-egg', name: 'Seed scrambled eggs', calories: 210, protein: 14, nutrients: { fat: 15, cholesterol_mg: 370 } }, 'Item 1');
check('rowOf name', egg.name === 'Seed scrambled eggs', egg.name);
check('rowOf reads nested group', egg.lines.includes('Total fat: 15 g') && egg.lines.includes('Cholesterol: 370 mg'), egg.lines.join(' | '));
check('rowOf line count', egg.lines.length === 4, egg.lines.join(' | '));
const nutrientList = rowOf({ title: 'Seed lentil soup', nutrients: [{ name: 'Protein', value: 12, unit: 'g' }, { name: 'Fiber', amount: 8, unit: 'g' }, { note: 'x' }] }, 'Item 1');
check('rowOf nutrient array', nutrientList.lines.join('|') === 'Protein: 12 g|Dietary fiber: 8 g', nutrientList.lines.join(' | '));
check('rowOf fallback name', rowOf({ calories: 50 }, 'Item 3').name === 'Item 3');

// rowsOfJSON
check('rowsOfJSON array', rowsOfJSON([{ name: 'A', calories: 1 }, { name: 'B', calories: 2 }]).length === 2);
check('rowsOfJSON items key', rowsOfJSON({ items: [{ name: 'A', calories: 1 }] })[0]?.name === 'A');
check('rowsOfJSON foods key', rowsOfJSON({ source: 'seed', foods: [{ name: 'A', protein: 3 }, { name: 'B', protein: 4 }] }).length === 2);
check('rowsOfJSON single object', rowsOfJSON({ name: 'Solo', calories: 90 }).length === 1);
check('rowsOfJSON drops rows with no values', rowsOfJSON([{ name: 'Empty' }, { name: 'Full', fat: 2 }]).length === 1);
check('rowsOfJSON scalar', rowsOfJSON(42).length === 0);
check('rowsOfJSON fallback names', rowsOfJSON([{ calories: 1 }, { calories: 2 }])[1]?.name === 'Item 2');

// rowsToText
const text = rowsToText([
  { name: 'A', lines: ['Calories: 1'] },
  { name: 'B', lines: ['Calories: 2', 'Protein: 3 g'] },
]);
check('rowsToText blocks', text === 'A\nCalories: 1\n\nB\nCalories: 2\nProtein: 3 g', JSON.stringify(text));

// formatOf / looksLikeJSON
check('formatOf .json', formatOf('meals.JSON', 'x') === 'json');
check('formatOf .csv', formatOf('log.csv', 'a,b') === 'csv');
check('formatOf .md', formatOf('notes.md', '# hi') === 'markdown');
check('formatOf .txt', formatOf('notes.txt', 'Calories 100') === 'text');
check('formatOf sniffs JSON with no extension', formatOf('', ' [{"a":1}] ') === 'json');
check('looksLikeJSON object', looksLikeJSON('{"a":1}'));
check('looksLikeJSON plain', !looksLikeJSON('Calories: 120'));

// readImport
const okJSON = readImport(
  'seed-day.json',
  JSON.stringify({
    meals: [
      { name: 'Seed oatmeal bowl', calories: 310, protein: 11, carbs: 54, fiber: 8, fat: 6 },
      { name: 'Seed chicken salad', calories: 420, protein: 38, total_fat: { value: 22, unit: 'g' }, sodium_mg: 640 },
      { name: 'Seed apple', calories: 95, carbohydrate: 25, sugars: 19 },
    ],
  }),
);
check('readImport JSON ok', okJSON.ok && okJSON.format === 'json' && okJSON.rows === 3, JSON.stringify(okJSON));
check('readImport JSON note', okJSON.note === 'Read 3 rows from seed-day.json. Check them before saving.', okJSON.note);
const bad = readImport('broken.json', '{"name": "x", ');
check('readImport invalid JSON', !bad.ok && bad.note.includes('not valid JSON'), bad.note);
const none = readImport('empty.json', '[{"name": "Nothing here"}]');
check('readImport no rows', !none.ok && none.note.includes('no food or drink rows'), none.note);
const blank = readImport('blank.txt', '   \n ');
check('readImport blank', !blank.ok);
const binary = readImport('photo.txt', 'abc\u0000def');
check('readImport binary', !binary.ok);
const plain = readImport('label.txt', 'Calories 200\nProtein 10g');
check('readImport plain text passes through', plain.ok && plain.text === 'Calories 200\nProtein 10g' && plain.rows === 0);
const long = readImport('long.md', 'x'.repeat(MAX_IMPORT_CHARS + 500));
check('readImport truncates', long.ok && long.text.length === MAX_IMPORT_CHARS && long.note.startsWith('Read the first part'), long.note);
const pastedJSON = readImport('', '[{"name":"Seed shake","calories":160,"protein":30}]');
check('readImport pasted JSON', pastedJSON.ok && pastedJSON.rows === 1 && pastedJSON.note.includes('The text'), pastedJSON.note);

// Converted JSON goes through the same reader as a paste.
const split = splitItems(okJSON.text, index);
check('splitItems finds 3 foods', split.items.length === 3, JSON.stringify(split.items.map((i) => i.name)));
check('splitItems keeps names', split.items.map((i) => i.name).join('|') === 'Seed oatmeal bowl|Seed chicken salad|Seed apple', split.items.map((i) => i.name).join('|'));
const [oat, salad, apple] = split.items.map((i) => parseText(i.text, index));
check('oatmeal calories', valueOf(oat, 'calories') === 310, String(valueOf(oat, 'calories')));
check('oatmeal protein', valueOf(oat, 'protein') === 11, String(valueOf(oat, 'protein')));
check('oatmeal carbs', valueOf(oat, 'carbs') === 54, String(valueOf(oat, 'carbs')));
check('salad protein', valueOf(salad, 'protein') === 38, String(valueOf(salad, 'protein')));
check('salad fat from {value, unit}', valueOf(salad, 'fat') === 22, String(valueOf(salad, 'fat')));
check('apple calories', valueOf(apple, 'calories') === 95, String(valueOf(apple, 'calories')));
check('no unmatched lines', [oat, salad, apple].every((r) => r.unmatched.length === 0), JSON.stringify([oat, salad, apple].map((r) => r.unmatched)));

const single = readImport('one.json', '{"name":"Seed yogurt","calories":150,"protein":15}');
check('single JSON row stays one food', splitItems(single.text, index).items.length === 0, JSON.stringify(splitItems(single.text, index).items));
check('single JSON row reads', valueOf(parseText(single.text, index), 'protein') === 15);

const withTotal = splitItems('Seed toast\nCalories: 120\nTotal fat: 3 g\n\nSeed jam\nCalories: 50\nTotal carbohydrate: 13 g\n\nMeal total\nCalories: 170', index);
check('"Total fat" stays inside its food', withTotal.items.length === 2 && withTotal.items[0].text.includes('Total fat: 3 g'), JSON.stringify(withTotal));
check('"Meal total" is still left out', withTotal.totals.length === 1, JSON.stringify(withTotal.totals));

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
