/**
 * Fixture checks for the Quick Paste nutrition parser. Run with: bun scripts/check-nutrition-parser.ts
 * Every fixture is hand-written in the layout of a real label, table or summary; none is copied from a product.
 */
import type { ParseResult } from '../src/features/nutrition/types/parse';
import { buildAliasIndex } from '../src/features/nutrition/utils/parse/aliases';
import { assemble, initialReview } from '../src/features/nutrition/utils/parse/parse-result';
import type { AliasIndex } from '../src/features/nutrition/utils/parse/aliases';
import { labelTextOf, parseLineAs, parseText as parseRaw } from '../src/features/nutrition/utils/parse/parse-text';
import { splitItems } from '../src/features/nutrition/utils/parse/split-items';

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

// Every single-food fixture below must stay one food: none may be split into items.
const singles: string[] = [];
const parseText = (text: string, idx: AliasIndex): ParseResult => {
  singles.push(text);
  return parseRaw(text, idx);
};

interface Want {
  key: string;
  value?: number;
  column?: string;
  badge?: string;
  noBadge?: string;
}

const dump = (r: ParseResult) =>
  r.rows.map((x) => `${x.key}=${JSON.stringify(x.values)}${x.badges.length ? `[${x.badges.join(',')}]` : ''}${x.dv !== undefined ? ` dv${x.dv}` : ''}`).join(' | ');

const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.02, Math.abs(b) * 0.005);

function expect(label: string, r: ParseResult, wants: Want[]) {
  for (const w of wants) {
    const rows = r.rows.filter((x) => x.key === w.key);
    if (rows.length === 0) {
      check(`${label}: has ${w.key}`, false, dump(r));
      continue;
    }
    const row = rows[0];
    const col = w.column ?? r.defaultColumn;
    if (w.value !== undefined) {
      const v = row.values[col];
      check(`${label}: ${w.key} = ${w.value} (${col})`, v !== undefined && near(v, w.value), `got ${v} · ${dump(r)}`);
    }
    if (w.badge) check(`${label}: ${w.key} badge ${w.badge}`, row.badges.includes(w.badge as never), `badges ${row.badges.join(',')}`);
    if (w.noBadge) check(`${label}: ${w.key} no badge ${w.noBadge}`, !row.badges.includes(w.noBadge as never), `badges ${row.badges.join(',')}`);
  }
}

const none = (label: string, r: ParseResult, keys: string[]) => {
  for (const k of keys) check(`${label}: no ${k} row`, !r.rows.some((x) => x.key === k), dump(r));
};

// 1. US Nutrition Facts panel
const us = parseText(
  `Nutrition Facts
8 servings per container
Serving size 2/3 cup (55g)
Amount per serving
Calories 230
% Daily Value*
Total Fat 8g 10%
  Saturated Fat 1g 5%
  Trans Fat 0g
Cholesterol 0mg 0%
Sodium 160mg 7%
Total Carbohydrate 37g 13%
  Dietary Fiber 4g 14%
  Total Sugars 12g
    Includes 10g Added Sugars 20%
Protein 3g
Vitamin D 2mcg 10%
Calcium 260mg 20%
Iron 8mg 45%
Potassium 240mg 6%
* The % Daily Value (DV) tells you how much a nutrient in a serving of food contributes to a daily diet. 2,000 calories a day is used for general nutrition advice.`,
  index,
);
expect('US panel', us, [
  { key: 'calories', value: 230, noBadge: 'inferred' },
  { key: 'fat', value: 8 },
  { key: 'sat_fat', value: 1 },
  { key: 'trans_fat', value: 0 },
  { key: 'cholesterol', value: 0 },
  { key: 'sodium', value: 160 },
  { key: 'carbs', value: 37 },
  { key: 'fiberTotal', value: 4 },
  { key: 'total_sugar', value: 12 },
  { key: 'added_sugar', value: 10 },
  { key: 'natural_sugar', value: 2, badge: 'derived' },
  { key: 'protein', value: 3 },
  { key: 'vitamin_d', value: 2 },
  { key: 'calcium', value: 260 },
  { key: 'iron', value: 8 },
  { key: 'potassium', value: 240 },
]);
check('US panel: serving 55 g', us.serving.grams === 55, JSON.stringify(us.serving));
check('US panel: 8 per container', us.serving.perContainer === 8, JSON.stringify(us.serving));
check('US panel: serving label', us.serving.label === '2/3 cup (55g)', JSON.stringify(us.serving));
check('US panel: default per serving', us.defaultColumn === 'serving', us.defaultColumn);
check('US panel: no unmatched', us.unmatched.length === 0, JSON.stringify(us.unmatched));
check('US panel: fat dv kept for reference', us.rows.find((r) => r.key === 'fat')?.dv === 10);

// 2. US Supplement Facts
const supp = parseText(
  `Supplement Facts
Serving Size 2 Softgels
Servings Per Container 30
Amount Per Serving    % Daily Value
Vitamin A (as retinyl palmitate) 3000 IU    333%
Vitamin C (as ascorbic acid) 90 mg    100%
Vitamin D3 (as cholecalciferol) 50 mcg (2,000 IU)    250%
Vitamin E (as d-alpha tocopherol) 30 IU    100%
Folate 680 mcg DFE (400 mcg folic acid)    170%
Folic Acid 200 mcg
Vitamin B12 (as cyanocobalamin) 2.4 mcg    100%
Biotin 30 mcg    100%
Mg (as magnesium citrate) 200 mg    48%
Zinc (as zinc oxide) 11 mg    100%
Iodine (as potassium iodide) 150 mcg    100%
Se 55 mcg    100%
I 150 mcg
Thiamin    100%
Fish Oil 1000 mg    †
Omega-3 Fatty Acids 600 mg    †
EPA (Eicosapentaenoic Acid) 360 mg    †
† Daily Value not established.
Other ingredients: gelatin, glycerin, water.`,
  index,
);
expect('Supplement', supp, [
  { key: 'vitamin_a', value: 900, badge: 'ambiguous' },
  { key: 'vitamin_c', value: 90 },
  { key: 'vitamin_d', value: 50, noBadge: 'converted' },
  { key: 'vitamin_e', value: 20.1, badge: 'ambiguous' },
  { key: 'b12', value: 2.4 },
  { key: 'b7', value: 30 },
  { key: 'magnesium', value: 200 },
  { key: 'zinc', value: 11 },
  { key: 'selenium', value: 55 },
  { key: 'omega3', value: 0.6, badge: 'converted' },
  { key: 'epa', value: 360 },
  { key: 'b1', badge: 'dvOnly' },
]);
const vitA = supp.rows.find((r) => r.key === 'vitamin_a');
check('Supplement: vitamin A form suggested retinol', vitA?.suggestedForm === 'retinol', String(vitA?.suggestedForm));
check('Supplement: vitamin E natural', supp.rows.find((r) => r.key === 'vitamin_e')?.suggestedForm === 'natural');
const folates = supp.rows.filter((r) => r.key === 'b9');
check('Supplement: two folate rows in conflict', folates.length === 2 && folates.every((r) => r.badges.includes('conflict')), dump(supp));
check('Supplement: folate DFE kept as printed', folates.some((r) => near(r.values.serving ?? 0, 680) && !r.badges.includes('converted')), dump(supp));
check('Supplement: folic acid × 1.7', folates.some((r) => near(r.values.serving ?? 0, 340) && r.badges.includes('converted')), dump(supp));
const iodine = supp.rows.filter((r) => r.key === 'iodine');
check('Supplement: iodine printed twice merges', iodine.length === 1, dump(supp));
check('Supplement: no potassium from "(as potassium iodide)"', !supp.rows.some((r) => r.key === 'potassium'), dump(supp));
check('Supplement: thiamin dv amount', near(supp.rows.find((r) => r.key === 'b1')?.dvAmount ?? 0, 1.2));
check('Supplement: fish oil unmatched with number', supp.unmatched.some((u) => /fish oil/i.test(u.line) && u.hasNumber), JSON.stringify(supp.unmatched));
check('Supplement: ingredients unmatched, no number', supp.unmatched.some((u) => /other ingredients/i.test(u.line) && !u.hasNumber), JSON.stringify(supp.unmatched));
check('Supplement: serving 2 softgels', supp.serving.label === '2 Softgels' && supp.serving.perContainer === 30, JSON.stringify(supp.serving));
const lone = parseText('I 150 mcg\nB 3 mg\nFe 18 mg', index);
expect('Symbols', lone, [
  { key: 'iodine', value: 150, badge: 'inferred' },
  { key: 'boron', value: 3, badge: 'inferred' },
  { key: 'iron', value: 18, noBadge: 'inferred' },
]);
none('Symbols', parseText('Mg 400 mg', index), ['iron']);
expect('Mg vs mg', parseText('Mg 400 mg', index), [{ key: 'magnesium', value: 400 }]);

// 3. EU per 100 g / per portion table
const eu = parseText(
  `Nutrition information
Typical values | Per 100g | Per 30g portion | %RI*
Energy | 1580 kJ / 378 kcal | 474 kJ / 113 kcal | 6%
Fat | 8.5 g | 2.6 g | 4%
of which saturates | 1,2 g | 0,4 g | 2%
Carbohydrate | 60 g | 18 g | 7%
of which sugars | 22 g | 6.6 g | 7%
of which polyols | 4 g | 1.2 g |
Fibre | 9 g | 2.7 g |
Protein | 10 g | 3 g | 6%
Salt | 0.5 g | 0.15 g | 3%
*Reference intake of an average adult (8400 kJ / 2000 kcal)`,
  index,
);
expect('EU table', eu, [
  { key: 'calories', value: 113, noBadge: 'converted' },
  { key: 'calories', value: 378, column: 'per100' },
  { key: 'fat', value: 2.6 },
  { key: 'sat_fat', value: 1.2, column: 'per100' },
  { key: 'carbs', value: 18 },
  { key: 'total_sugar', value: 6.6 },
  { key: 'sugar_alcohol', value: 1.2 },
  { key: 'fiberTotal', value: 2.7 },
  { key: 'protein', value: 3 },
  { key: 'sodium', value: 59.01, badge: 'converted' },
  { key: 'sodium', value: 196.7, column: 'per100' },
]);
check('EU table: columns per100 + serving', eu.columns.map((c) => c.kind).join(',') === 'per100,serving', JSON.stringify(eu.columns));
check('EU table: default is the portion', eu.defaultColumn === 'serving', eu.defaultColumn);
check('EU table: portion 30 g', eu.columns.find((c) => c.kind === 'serving')?.grams === 30, JSON.stringify(eu.columns));
check('EU table: no unmatched', eu.unmatched.length === 0, JSON.stringify(eu.unmatched));

const euPlain = parseText(
  `NUTRITION DECLARATION
Per 100 g    Per portion (40 g)
Energy  1680 kJ   672 kJ
        400 kcal  160 kcal
Fat  12 g  4.8 g
- of which saturates  3 g  1.2 g
Carbohydrate  62 g  24.8 g
- of which sugars  1.5 g  0.6 g
Protein  9 g  3.6 g
Salt  1.1 g  0.44 g`,
  index,
);
expect('EU plain', euPlain, [
  { key: 'calories', value: 160 },
  { key: 'calories', value: 400, column: 'per100' },
  { key: 'fat', value: 4.8 },
  { key: 'sat_fat', value: 1.2 },
  { key: 'sodium', value: 173.1 },
]);
check('EU plain: default portion', euPlain.defaultColumn === 'serving' && euPlain.columns.find((c) => c.id === 'serving')?.grams === 40, JSON.stringify(euPlain.columns));

const euKJ = parseText('Energy (kJ) 1580\nEnergy (kcal) 378\nSodium 200 mg\nSalt 0.5 g', parseIndex());
function parseIndex() {
  return index;
}
const kcalRows = euKJ.rows.filter((r) => r.key === 'calories');
check('EU kJ + kcal rows: kcal kept only', kcalRows.length === 1 && near(kcalRows[0].values.serving ?? 0, 378), dump(euKJ));
check('EU: salt dropped when sodium printed', euKJ.rows.filter((r) => r.key === 'sodium').length === 1 && near(euKJ.rows.find((r) => r.key === 'sodium')?.values.serving ?? 0, 200), dump(euKJ));
expect('kJ only', parseText('Energy 1046 kJ', index), [{ key: 'calories', value: 250, badge: 'converted' }]);

// 4. Canadian bilingual
const ca = parseText(
  `Nutrition Facts
Valeur nutritive
Per 1 cup (250 mL) / pour 1 tasse (250 mL)
Calories 110        % Daily Value* / % valeur quotidienne*
Fat / Lipides 0 g    0 %
  Saturated / saturés 0 g    0 %
  + Trans / trans 0 g
Carbohydrate / Glucides 26 g
  Fibre / Fibres 0 g    0 %
  Sugars / Sucres 22 g    22 %
Protein / Protéines 2 g
Cholesterol / Cholestérol 0 mg
Sodium 0 mg    0 %
Potassium 450 mg    10 %
Calcium 20 mg    2 %
Iron / Fer 0.3 mg    2 %
Vitamin C / Vitamine C 60 mg 67 %
*5% or less is a little, 15% or more is a lot
*5% ou moins c'est peu, 15% ou plus c'est beaucoup`,
  index,
);
expect('Canada', ca, [
  { key: 'calories', value: 110 },
  { key: 'fat', value: 0 },
  { key: 'sat_fat', value: 0 },
  { key: 'trans_fat', value: 0 },
  { key: 'carbs', value: 26 },
  { key: 'fiberTotal', value: 0 },
  { key: 'total_sugar', value: 22 },
  { key: 'protein', value: 2 },
  { key: 'potassium', value: 450 },
  { key: 'iron', value: 0.3 },
  { key: 'vitamin_c', value: 60 },
]);
check('Canada: serving 1 cup 250 mL', ca.serving.label === '1 cup (250 mL)' && ca.serving.ml === 250, JSON.stringify(ca.serving));
check('Canada: one serving column', ca.columns.length === 1 && ca.columns[0].kind === 'serving', JSON.stringify(ca.columns));
check('Canada: no unmatched', ca.unmatched.length === 0, JSON.stringify(ca.unmatched));

// 5. AI bulleted summary
const ai = parseText(
  `Here's an estimate for your chicken burrito bowl:

**Estimated macros (1 bowl, ~450 g):**
- **Calories:** ~650 kcal
- **Protein:** 42 g
- **Carbs:** 68 g (net 56 g)
- **Fat:** 22g
- **Fiber:** 12 g
- **Sodium:** 1,450 mg
- Sugar: 6-8 g
- Net carbs: 56 g

These are approximations; restaurant portions vary.`,
  index,
);
expect('AI bullets', ai, [
  { key: 'calories', value: 650 },
  { key: 'protein', value: 42 },
  { key: 'carbs', value: 68 },
  { key: 'fat', value: 22 },
  { key: 'fiberTotal', value: 12 },
  { key: 'sodium', value: 1450 },
  { key: 'total_sugar', value: 7, badge: 'inferred' },
]);
check('AI bullets: printed net carbs noted, not saved', ai.printedNetCarbs === 56 && !ai.rows.some((r) => r.key === 'netCarbs'), String(ai.printedNetCarbs));
check('AI bullets: chatter kept as unmatched', ai.unmatched.some((u) => /restaurant/i.test(u.line)), JSON.stringify(ai.unmatched));
const one = parseText('Approximately 520 calories, 35g protein, 45g carbs, 20g fat.', index);
expect('AI one-liner', one, [
  { key: 'calories', value: 520 },
  { key: 'protein', value: 35 },
  { key: 'carbs', value: 45 },
  { key: 'fat', value: 20 },
]);
const semi = parseText('Protein 30g; Carbs 40g · Fat 10g; Sugar alcohols 5 g; Erythritol 3g', index);
expect('Semicolons', semi, [
  { key: 'protein', value: 30 },
  { key: 'carbs', value: 40 },
  { key: 'fat', value: 10 },
  { key: 'sugar_alcohol', value: 5, noBadge: 'derived' },
  { key: 'polyol_erythritol', value: 3 },
]);

// 6. Website tables (tab and markdown)
const web = parseText(
  `Nutrient\tAmount\t% DV
Calories\t200\t
Total Fat\t10 g\t13%
Sodium\t\t20%
Vitamin D\t400 IU\t
Vitamin A\t\t10%
Erythritol\t4 g\t
Xylitol\t2 g\t`,
  index,
);
expect('Web tab table', web, [
  { key: 'calories', value: 200 },
  { key: 'fat', value: 10 },
  { key: 'vitamin_d', value: 10, badge: 'converted' },
  { key: 'sodium', badge: 'dvOnly' },
  { key: 'sugar_alcohol', value: 6, badge: 'derived' },
]);
check('Web tab table: sodium %DV-only amount', near(web.rows.find((r) => r.key === 'sodium')?.dvAmount ?? 0, 460), dump(web));
const md = parseText(
  `| Nutrient | Per serving (28 g) | Per 100 g |
|---|---|---|
| Calories | 160 | 571 |
| Protein | 6 g | 21.4 g |
| Total fat | 14 g | 50 g |
| Magnesium | 64 mg | 229 mg |`,
  index,
);
expect('Markdown table', md, [
  { key: 'calories', value: 160 },
  { key: 'calories', value: 571, column: 'per100' },
  { key: 'protein', value: 6 },
  { key: 'magnesium', value: 229, column: 'per100' },
]);
check('Markdown table: serving grams 28', md.columns.find((c) => c.id === 'serving')?.grams === 28, JSON.stringify(md.columns));

// 7. Noisy OCR
const ocr = parseText(
  `Nutritlon Facts
Servlng size 1 cup (228g)
Calorles 25O
Total Fat l2g 18%
Sodiurn 47Omg 20%
Total Carbohydrate 3lg 10%
Dietary Fiber Og 0%
Protein 5q
Vitarnin C 2rng 4%`,
  index,
);
expect('OCR', ocr, [
  { key: 'calories', value: 250, badge: 'inferred' },
  { key: 'fat', value: 12 },
  { key: 'sodium', value: 470 },
  { key: 'carbs', value: 31 },
  { key: 'fiberTotal', value: 0 },
  { key: 'protein', value: 5 },
  { key: 'vitamin_c', value: 2 },
]);
check('OCR: serving 228 g', ocr.serving.grams === 228, JSON.stringify(ocr.serving));

// Review assembly: column, multiplier, edits, conflicts, %DV conversion, IU forms
const r1 = initialReview(us);
const a1 = assemble(us, { ...r1, multiplier: 2 }, [], index.targets);
check('Assemble: 2x calories', a1.nutrients.calories === 460 && a1.base.calories === 230, JSON.stringify(a1.base));
check('Assemble: derived flag, natural sugar not stored', a1.flags.includes('derived') && a1.nutrients.micros.natural_sugar === undefined, JSON.stringify(a1.flags));
check('Assemble: fiber total stored', a1.base.fiberTotal === 4);
const a2 = assemble(eu, { ...initialReview(eu), column: 'per100' }, [], index.targets);
check('Assemble: per 100 g column', a2.base.calories === 378 && a2.flags.includes('converted'), JSON.stringify(a2.base));
const folA = supp.rows.find((r) => r.key === 'b9' && r.badges.includes('converted'));
const a3 = assemble(supp, { ...initialReview(supp), conflictPick: { b9: folA?.id ?? '' } }, [], index.targets);
check('Assemble: conflict pick used', near(a3.base.micros.b9 ?? 0, 340), JSON.stringify(a3.base.micros));
const thiamin = supp.rows.find((r) => r.key === 'b1');
const a4 = assemble(supp, { ...initialReview(supp), dvConvert: { [thiamin?.id ?? '']: true } }, [], index.targets);
check('Assemble: %DV converted on request', near(a4.base.micros.b1 ?? 0, 1.2));
check('Assemble: %DV not recorded by default', a3.base.micros.b1 === undefined);
const a5 = assemble(supp, { ...initialReview(supp), formPick: { [vitA?.id ?? '']: 'bc_food' } }, [], index.targets);
check('Assemble: vitamin A form pick', near(a5.base.micros.vitamin_a ?? 0, 150), String(a5.base.micros.vitamin_a));
const a6 = assemble(us, { ...r1, edits: { [us.rows.find((r) => r.key === 'protein')?.id ?? '']: '5' } }, [], index.targets);
check('Assemble: edit wins', a6.base.protein === 5);
const a7 = assemble(us, { ...r1, excluded: { [us.rows.find((r) => r.key === 'protein')?.id ?? '']: true } }, [], index.targets);
check('Assemble: excluded row dropped', a7.base.protein === 0);

// Map to… and custom aliases
const mapped = parseLineAs('Fish Oil 1000 mg', 'omega3', index, supp.columns);
check('Map to: fish oil as omega-3 g', near(mapped?.values.serving ?? 0, 1), JSON.stringify(mapped));
check('Map to: label text', labelTextOf('Fish Oil 1000 mg †') === 'fish oil', labelTextOf('Fish Oil 1000 mg †'));
const custom = parseText('Fish Oil 1000 mg', buildAliasIndex([], { 'fish oil': 'omega3' }));
expect('Custom alias', custom, [{ key: 'omega3', value: 1 }]);

// Two lines pasted without the break between them
const glued = parseText('Dietary Fiber 3gProtein 10g', index);
expect('Glued lines', glued, [{ key: 'fiberTotal', value: 3 }, { key: 'protein', value: 10 }]);

// Multi-item pastes: each food keeps its own values instead of reading as one label printed twice.
const sumOf = (text: string, key: 'calories' | 'protein' | 'carbs' | 'fat') => {
  const r = parseRaw(text, index);
  return assemble(r, initialReview(r), [], index.targets).base[key];
};
const lines = splitItems(
  `Breakfast
- Eggs (2 large): 140 kcal, 12 g protein, 1 g carbs, 10 g fat
- Toast, 1 slice: 80 cal, 3g protein, 15g carbs, 1g fat
- Coffee with cream - 50 kcal, 1 g protein, 1 g carbs, 5 g fat
**Total:** 270 kcal, 16 g protein, 17 g carbs, 16 g fat`,
  index,
);
check('Multi lines: 3 items', lines.items.length === 3, JSON.stringify(lines.items));
check('Multi lines: names', lines.items.map((i) => i.name).join('|') === 'Eggs (2 large)|Toast, 1 slice|Coffee with cream', lines.items.map((i) => i.name).join('|'));
check('Multi lines: total left out', lines.totals.length === 1, JSON.stringify(lines.totals));
check('Multi lines: eggs protein', near(sumOf(lines.items[0]?.text ?? '', 'protein'), 12));
check('Multi lines: toast calories', near(sumOf(lines.items[1]?.text ?? '', 'calories'), 80));
check('Multi lines: coffee fat', near(sumOf(lines.items[2]?.text ?? '', 'fat'), 5));
check('Multi lines: no conflicts', lines.items.every((i) => !parseRaw(i.text, index).rows.some((r) => r.badges.includes('conflict'))));

const blocks = splitItems(
  `Chicken breast (6 oz)
Calories: 280
Protein: 52 g
Fat: 6 g

White rice, 1 cup
Calories 205
Carbohydrates 45 g
Protein 4 g`,
  index,
);
check('Multi blocks: 2 items', blocks.items.length === 2, JSON.stringify(blocks.items));
check('Multi blocks: chicken protein', near(sumOf(blocks.items[0]?.text ?? '', 'protein'), 52));
check('Multi blocks: rice carbs', near(sumOf(blocks.items[1]?.text ?? '', 'carbs'), 45));
check('Multi blocks: rice name', blocks.items[1]?.name === 'White rice, 1 cup', blocks.items[1]?.name);

const table = splitItems(
  `| Food | Calories | Protein (g) | Carbs (g) | Fat (g) |
|---|---|---|---|---|
| Greek yogurt | 100 | 17 | 6 | 0 |
| Blueberries | 85 | 1 | 21 | 0.5 |
| Total | 185 | 18 | 27 | 0.5 |`,
  index,
);
check('Multi table: 2 items', table.items.length === 2, JSON.stringify(table.items));
check('Multi table: total left out', table.totals.length === 1);
check('Multi table: yogurt protein', near(sumOf(table.items[0]?.text ?? '', 'protein'), 17));
check('Multi table: blueberries carbs', near(sumOf(table.items[1]?.text ?? '', 'carbs'), 21));

const tsv = splitItems('Food\tkcal\tProtein\tFat\nApple\t95\t0.5\t0.3\nAlmonds, 1 oz\t164\t6\t14', index);
check('Multi tabs: 2 items', tsv.items.length === 2, JSON.stringify(tsv.items));
check('Multi tabs: almonds calories', near(sumOf(tsv.items[1]?.text ?? '', 'calories'), 164), tsv.items[1]?.text);

check('Multi: one food stays one', splitItems('Eggs (2 large): 140 kcal, 12 g protein, 10 g fat', index).items.length === 0);
check('Multi: one named block stays one', splitItems('Oatmeal\nCalories 150\nProtein 5 g', index).items.length === 0);

// 1. A one-line summary with a serving weight in parentheses beside the energy.
const sandwich = parseText(
  'Sandwich (226g, 1 sandwich): 590 cal, 18g protein, 73g carbs, 2g fiber, 6g sugar, 3g added sugar, 25g fat, 12g sat fat, 0g trans fat, 50mg cholesterol, 1170mg sodium, 400mg potassium, 300mg calcium, 5.1mg iron, 0mcg vitamin d',
  index,
);
expect('Sandwich', sandwich, [
  { key: 'calories', value: 590 },
  { key: 'protein', value: 18 },
  { key: 'carbs', value: 73 },
  { key: 'fiberTotal', value: 2 },
  { key: 'total_sugar', value: 6 },
  { key: 'added_sugar', value: 3 },
  { key: 'fat', value: 25 },
  { key: 'sat_fat', value: 12 },
  { key: 'trans_fat', value: 0 },
  { key: 'cholesterol', value: 50 },
  { key: 'sodium', value: 1170 },
  { key: 'potassium', value: 400 },
  { key: 'calcium', value: 300 },
  { key: 'iron', value: 5.1 },
  { key: 'vitamin_d', value: 0 },
]);
check('Sandwich: no unmatched lines', sandwich.unmatched.length === 0, JSON.stringify(sandwich.unmatched));
check('Sandwich: serving grams', sandwich.serving.grams === 226, JSON.stringify(sandwich.serving));
check('Sandwich: serving label', sandwich.serving.label === '1 sandwich', JSON.stringify(sandwich.serving));

// 2. A prefix before the food name is not part of the name.
const prefixed = parseText('Item: Greek yogurt, 150 cal, 15g protein, 8g carbs, 4g fat', index);
expect('Prefix', prefixed, [
  { key: 'calories', value: 150 },
  { key: 'protein', value: 15 },
  { key: 'carbs', value: 8 },
  { key: 'fat', value: 4 },
]);
check('Prefix: no unmatched lines', prefixed.unmatched.length === 0, JSON.stringify(prefixed.unmatched));

// 3. A comma-separated header line names its columns.
const commaHeader = parseText('Per serving, per 100 g\nCalories 250 120\nProtein 10 g 5 g', index);
check('Comma header: two columns', commaHeader.columns.length === 2, JSON.stringify(commaHeader.columns));
expect('Comma header', commaHeader, [
  { key: 'calories', value: 250, column: 'serving' },
  { key: 'calories', value: 120, column: 'per100' },
  { key: 'protein', value: 10, column: 'serving' },
  { key: 'protein', value: 5, column: 'per100' },
]);

for (const text of singles) {
  const split = splitItems(text, index);
  check(`Single stays single: ${text.slice(0, 40).replace(/\n/g, ' / ')}`, split.items.length === 0, split.items.map((i) => i.name).join(' | '));
}

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
