/**
 * Checks for the recipe and meal plan importers, serving scaling and Cook Mode steps and timers.
 * Run with: bun scripts/check-cookbook-importers.ts. Every fixture is hand-written.
 */
import { parseIngredientLine, leadingAmount } from '../src/features/nutrition/utils/cook/ingredient-line';
import { clock, splitSteps, stepTimer } from '../src/features/nutrition/utils/cook/cook-steps';
import { minutesOf, parseRecipes, servingsOf } from '../src/features/nutrition/utils/cook/recipe-import';
import { dayOfLabel, parsePlan, planItemOf, resolvePlan, servingsIn, slotFor } from '../src/features/nutrition/utils/cook/plan-import';
import { ingredientText, scaleAmount, servingFactor } from '../src/features/nutrition/utils/cook/scale-recipe';
import { readNutritionText } from '../src/features/nutrition/utils/cook/read-nutrition';
import { buildAliasIndex } from '../src/features/nutrition/utils/parse/aliases';
import type { MealSlot, Nutrients, Recipe, SavedMeal } from '../src/features/nutrition/types/nutrition';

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
const near = (a: number | undefined, b: number) => a !== undefined && Math.abs(a - b) < 0.01;
const index = buildAliasIndex();
const J = (v: unknown) => JSON.stringify(v);

// Amounts
check('amount 1', leadingAmount('1 cup').amount === 1);
check('amount 1.5', near(leadingAmount('1.5 cups').amount, 1.5));
check('amount 1/2', near(leadingAmount('1/2 cup').amount, 0.5));
check('amount 1 1/2', near(leadingAmount('1 1/2 cups').amount, 1.5));
check('amount ½', near(leadingAmount('½ cup').amount, 0.5));
check('amount 1½', near(leadingAmount('1½ cups').amount, 1.5));
check('amount 2 ¼', near(leadingAmount('2 ¼ tsp').amount, 2.25));
check('amount range keeps first', leadingAmount('2-3 cloves garlic').amount === 2 && leadingAmount('2-3 cloves garlic').rest === 'cloves garlic', J(leadingAmount('2-3 cloves garlic')));
check('amount none', leadingAmount('Salt to taste').amount === undefined);

// Ingredient lines
const ing = (s: string) => parseIngredientLine(s);
check('ing cups oats', J(ing('1 1/2 cups rolled oats')) === J({ amount: 1.5, unit: 'cup', name: 'rolled oats' }), J(ing('1 1/2 cups rolled oats')));
check('ing 200g', J(ing('200g chicken breast')) === J({ amount: 200, unit: 'g', name: 'chicken breast' }), J(ing('200g chicken breast')));
check('ing eggs count', J(ing('3 eggs')) === J({ amount: 3, name: 'eggs' }), J(ing('3 eggs')));
check('ing cloves', J(ing('2 cloves garlic, minced')) === J({ amount: 2, unit: 'clove', name: 'garlic, minced' }), J(ing('2 cloves garlic, minced')));
check('ing can with size', J(ing('1 (14 oz) can black beans')) === J({ amount: 1, unit: 'can', name: 'black beans' }), J(ing('1 (14 oz) can black beans')));
check('ing to taste', J(ing('Salt to taste')) === J({ name: 'Salt to taste' }), J(ing('Salt to taste')));
check('ing bullet', ing('- 2 tbsp olive oil')?.unit === 'tbsp' && ing('- 2 tbsp olive oil')?.name === 'olive oil', J(ing('- 2 tbsp olive oil')));
check('ing T is tbsp', ing('1 T butter')?.unit === 'tbsp', J(ing('1 T butter')));
check('ing litre', ing('1.5 litres stock')?.unit === 'L', J(ing('1.5 litres stock')));
check('ing fl oz', ing('8 fl oz milk')?.unit === 'fl oz' && ing('8 fl oz milk')?.name === 'milk', J(ing('8 fl oz milk')));
check('ing lb', ing('1 lb ground beef')?.unit === 'lb', J(ing('1 lb ground beef')));
check('ing "of"', ing('2 cups of spinach')?.name === 'spinach', J(ing('2 cups of spinach')));
check('ing blank', ing('   ') === undefined);
check('ing word not unit', ing('2 large onions')?.unit === 'large' || ing('2 large onions')?.name === 'large onions', J(ing('2 large onions')));

// Minutes and servings
check('minutes 10 min', minutesOf('10 min') === 10);
check('minutes 1 hr 15 min', minutesOf('1 hr 15 min') === 75, String(minutesOf('1 hr 15 min')));
check('minutes ISO', minutesOf('PT1H15M') === 75 && minutesOf('PT20M') === 20);
check('minutes number', minutesOf(25) === 25);
check('servings Serves 4-6', servingsOf('Serves 4-6') === 4);
check('servings array', servingsOf(['6 servings']) === 6);
check('servings none', servingsOf('a few') === undefined);

// Recipe text
const md = `# Seed Chili
Serves: 6
Prep: 15 min
Cook: 1 hr
Category: Dinner
Tags: beef, batch

A weeknight pot.

## Ingredients
- 2 lb ground beef
- 1 (14 oz) can kidney beans
- 2 tbsp chili powder
- Salt to taste

## Instructions
1. Brown the beef for 10 minutes.
2. Add everything and simmer 45 min.
3. Rest 5 minutes before serving.

## Nutrition
Calories: 420
Protein: 34 g
Total fat: 22 g

## Notes
Freezes well.

---

# Seed Overnight Oats
Servings: 2

Ingredients:
- 1 cup rolled oats
- 1 cup milk
- 1/2 cup blueberries

Steps:
1. Mix in a jar.
2. Chill overnight.
`;
const recipes = parseRecipes(md, 'markdown', index);
check('md two recipes', recipes.length === 2, J(recipes.map((r) => r.title)));
const [chili, oats] = recipes;
check('md title', chili?.title === 'Seed Chili', chili?.title);
check('md servings', chili?.servings === 6);
check('md prep/cook', chili?.prepMinutes === 15 && chili?.cookMinutes === 60, J([chili?.prepMinutes, chili?.cookMinutes]));
check('md category/tags', chili?.category === 'Dinner' && J(chili?.tags) === J(['beef', 'batch']), J([chili?.category, chili?.tags]));
check('md ingredients', chili?.ingredients.length === 4, J(chili?.ingredients));
check('md first ingredient', chili?.ingredients[0].amount === 2 && chili?.ingredients[0].unit === 'lb' && chili?.ingredients[0].name === 'ground beef', J(chili?.ingredients[0]));
check('md steps', chili?.steps.length === 3 && chili?.steps[0] === 'Brown the beef for 10 minutes.', J(chili?.steps));
check('md nutrition calories', chili?.perServing?.calories === 420, J(chili?.perServing));
check('md nutrition protein/fat', chili?.perServing?.protein === 34 && chili?.perServing?.fat === 22, J(chili?.perServing));
check('md notes keep description and notes', chili?.notes === 'A weeknight pot.\nFreezes well.', J(chili?.notes));
check('md second recipe', oats?.title === 'Seed Overnight Oats' && oats.servings === 2 && oats.ingredients.length === 3 && oats.steps.length === 2, J(oats));
check('md second no nutrition', oats?.perServing === undefined);

const plainTxt = `Recipe: Seed Egg Muffins
Makes 12
Ingredients
10 eggs
1 cup spinach
Directions
Whisk the eggs.
Bake 20 minutes.
Recipe: Seed Tuna Salad
Ingredients
1 can tuna
2 tbsp mayonnaise
Method
Mix.`;
const plain = parseRecipes(plainTxt, 'text', index);
check('txt Recipe: lines split', plain.length === 2, J(plain.map((r) => r.title)));
check('txt makes 12', plain[0]?.servings === 12);
check('txt steps unnumbered', plain[0]?.steps.length === 2, J(plain[0]?.steps));
check('txt default servings 1', plain[1]?.servings === 1);
const loose = parseRecipes('Seed Quick Salad\n- 2 cups lettuce\n- 1 tomato\n1. Chop.\n2. Toss.', 'text', index);
check('txt no sections', loose.length === 1 && loose[0].ingredients.length === 2 && loose[0].steps.length === 2 && loose[0].title === 'Seed Quick Salad', J(loose));
check('txt nothing usable', parseRecipes('Just a sentence about dinner.', 'text', index).length === 0);

// Recipe JSON
const json = JSON.stringify({
  recipes: [
    {
      title: 'Seed Shakshuka',
      servings: 4,
      prepTime: 'PT10M',
      cookTime: 'PT25M',
      category: 'Breakfast',
      tags: ['eggs', 'skillet'],
      ingredients: ['6 eggs', { name: 'crushed tomatoes', amount: 28, unit: 'oz' }, { quantity: '1 1/2', unit: 'tsp', item: 'cumin' }],
      steps: ['Simmer the sauce 15 minutes.', { text: 'Crack in the eggs and cover 8 min.' }],
      nutrition: { calories: 260, protein: 17, fat: 15, carbs: 14 },
    },
    { name: 'Seed Rice', recipeYield: '3 cups', recipeIngredient: ['1 cup rice', '2 cups water'], recipeInstructions: [{ '@type': 'HowToStep', text: 'Boil 18 minutes.' }], nutrition: { '@type': 'NutritionInformation', calories: '205 calories', proteinContent: '4 g' } },
  ],
});
const fromJSON = parseRecipes(json, 'json', index);
check('json two recipes', fromJSON.length === 2, J(fromJSON.map((r) => r.title)));
const shak = fromJSON[0];
check('json fields', shak?.servings === 4 && shak.prepMinutes === 10 && shak.cookMinutes === 25 && shak.category === 'Breakfast' && shak.tags.length === 2, J(shak));
check('json ingredient object', shak?.ingredients[1].amount === 28 && shak.ingredients[1].unit === 'oz' && shak.ingredients[1].name === 'crushed tomatoes', J(shak?.ingredients[1]));
check('json ingredient string qty', near(shak?.ingredients[2].amount, 1.5) && shak?.ingredients[2].unit === 'tsp', J(shak?.ingredients[2]));
check('json steps mixed', shak?.steps.length === 2 && shak.steps[1].startsWith('Crack'), J(shak?.steps));
check('json nutrition', shak?.perServing?.calories === 260 && shak.perServing.protein === 17 && shak.perServing.carbs === 14, J(shak?.perServing));
check('json schema.org yield', fromJSON[1]?.servings === 3);
check('json schema.org nutrition', fromJSON[1]?.perServing?.calories === 205 && fromJSON[1]?.perServing?.protein === 4, J(fromJSON[1]?.perServing));
check('json schema.org steps', fromJSON[1]?.steps[0] === 'Boil 18 minutes.');
check('json single object', parseRecipes(JSON.stringify({ name: 'Seed Toast', ingredients: ['1 slice bread'] }), 'json', index).length === 1);
check('json @graph', parseRecipes(JSON.stringify({ '@graph': [{ '@type': 'WebPage' }, { '@type': 'Recipe', name: 'Seed G', recipeIngredient: ['1 egg'] }] }), 'json', index).length === 1);
check('json invalid', parseRecipes('{"name": ', 'json', index).length === 0);

// Recipe CSV
const csv = `recipe,servings,ingredient,quantity,unit,step,calories,protein
Seed Pancakes,4,flour,2,cup,Whisk dry ingredients.,310,9
,,milk,1.5,cup,Add milk and eggs.,,
,,eggs,2,,Cook 3 minutes per side.,,
"Seed Smoothie, Green",1,spinach,1,cup,Blend.,120,3`;
const fromCSV = parseRecipes(csv, 'csv', index);
check('csv two recipes', fromCSV.length === 2, J(fromCSV.map((r) => r.title)));
check('csv ingredients grouped', fromCSV[0]?.ingredients.length === 3 && fromCSV[0].steps.length === 3, J(fromCSV[0]));
check('csv quantity+unit', near(fromCSV[0]?.ingredients[1].amount, 1.5) && fromCSV[0]?.ingredients[1].unit === 'cup', J(fromCSV[0]?.ingredients[1]));
check('csv count', fromCSV[0]?.ingredients[2].amount === 2 && fromCSV[0]?.ingredients[2].unit === undefined, J(fromCSV[0]?.ingredients[2]));
check('csv nutrition', fromCSV[0]?.perServing?.calories === 310 && fromCSV[0]?.perServing?.protein === 9, J(fromCSV[0]?.perServing));
check('csv quoted title', fromCSV[1]?.title === 'Seed Smoothie, Green', fromCSV[1]?.title);
check('csv servings', fromCSV[0]?.servings === 4 && fromCSV[1]?.servings === 1);

// Scaling
check('factor 4→2', servingFactor(4, 2) === 0.5);
check('factor 4→6', servingFactor(4, 6) === 1.5);
check('factor bad base', servingFactor(0, 3) === 1);
check('scaleAmount', scaleAmount(1.5, 2) === 3 && scaleAmount(undefined, 2) === undefined);
check('ingredientText 0.5x', ingredientText({ amount: 1, unit: 'cup', name: 'oats' }, 0.5) === '1/2 cup oats', ingredientText({ amount: 1, unit: 'cup', name: 'oats' }, 0.5));
check('ingredientText 1.5x', ingredientText({ amount: 1, unit: 'cup', name: 'oats' }, 1.5) === '1 1/2 cups oats', ingredientText({ amount: 1, unit: 'cup', name: 'oats' }, 1.5));
check('ingredientText 2x count', ingredientText({ amount: 3, name: 'eggs' }, 2) === '6 eggs');
check('ingredientText no amount', ingredientText({ name: 'salt' }, 3) === 'salt');
check('ingredientText 1/3', ingredientText({ amount: 1, unit: 'cup', name: 'rice' }, 1 / 3) === '1/3 cup rice', ingredientText({ amount: 1, unit: 'cup', name: 'rice' }, 1 / 3));

// Cook Mode
check('timer 15 min', stepTimer('Simmer 15 min.') === 900);
check('timer 1 hour', stepTimer('Roast for 1 hour.') === 3600);
check('timer 1 1/2 hours', stepTimer('Braise 1 1/2 hours, covered.') === 5400, String(stepTimer('Braise 1 1/2 hours, covered.')));
check('timer 1 hr 20 min', stepTimer('Bake 1 hr 20 min until set.') === 4800, String(stepTimer('Bake 1 hr 20 min until set.')));
check('timer 1h30', stepTimer('Smoke 1h30 at 225F.') === 5400, String(stepTimer('Smoke 1h30 at 225F.')));
check('timer seconds', stepTimer('Microwave 30 seconds.') === 30);
check('timer range lower', stepTimer('Cook 10-12 minutes.') === 600, String(stepTimer('Cook 10-12 minutes.')));
check('timer ½', stepTimer('Rest ½ hour.') === 1800, String(stepTimer('Rest ½ hour.')));
check('timer none', stepTimer('Season with salt.') === undefined);
check('timer ignores temps', stepTimer('Preheat oven to 400 degrees.') === undefined);
check('timer ignores sizes', stepTimer('Cut into 2 small pieces.') === undefined);
check('timer first only', stepTimer('Bake 20 minutes, then rest 5 minutes.') === 1200, String(stepTimer('Bake 20 minutes, then rest 5 minutes.')));
check('clock', clock(905) === '15:05' && clock(3725) === '1:02:05' && clock(0) === '0:00');
check('splitSteps numbering', J(splitSteps('1. Mix\n2) Bake\nStep 3: Cool')) === J(['Mix', 'Bake', 'Cool']), J(splitSteps('1. Mix\n2) Bake\nStep 3: Cool')));

// Plans: day labels from a Sunday start
const start = new Date(2026, 11, 13); // Sunday Dec 13 2026
check('day Monday', dayOfLabel('Monday', start) === '2026-12-14', String(dayOfLabel('Monday', start)));
check('day Sunday is start', dayOfLabel('Sun', start) === '2026-12-13');
check('day Saturday', dayOfLabel('saturday:', start) === '2026-12-19');
check('day ISO', dayOfLabel('2026-12-20', start) === '2026-12-20');
check('day M/D', dayOfLabel('12/16', start) === '2026-12-16');
check('day M/D past rolls year', dayOfLabel('1/2', start) === '2027-01-02');
check('day Dec 15', dayOfLabel('Tue Dec 15', start) === '2026-12-15', String(dayOfLabel('Tue Dec 15', start)));
check('day January 3', dayOfLabel('January 3rd', start) === '2027-01-03');
check('day Day 3', dayOfLabel('Day 3', start) === '2026-12-15');
check('day tomorrow', dayOfLabel('Tomorrow', start) === '2026-12-14');
check('day none', dayOfLabel('Breakfast', start) === undefined);
check('servingsIn (2 servings)', J(servingsIn('Chili (2 servings)')) === J({ servings: 2, rest: 'Chili' }));
check('servingsIn x2', servingsIn('Eggs x2').servings === 2 && servingsIn('2x Eggs').servings === 2);
check('servingsIn none', servingsIn('Eggs').servings === 1);
const item = planItemOf('Greek yogurt bowl (2 servings) — 450 cal, 30 g protein', index, 'Breakfast');
check('plan item name', item?.name === 'Greek yogurt bowl' && item.servings === 2 && item.slotName === 'Breakfast', J(item));
check('plan item nutrients', item?.nutrients?.calories === 450 && item?.nutrients?.protein === 30, J(item?.nutrients));
check('readNutritionText short forms', readNutritionText('320 kcal, 25 g protein, 12 g fat', index)?.fat === 12);

const planMd = `## Monday
Breakfast: Seed Overnight Oats
Lunch: Seed Tuna Salad — 380 cal, 32 g protein
Dinner: Seed Chili (2 servings)

## Tuesday
### Breakfast
- Seed eggs x2 — 140 cal, 12 g protein
### Snack
- Seed almonds; Seed apple

Day 3
Meal 2: Seed shake — 160 cal, 30 g protein`;
const plan = parsePlan(planMd, 'markdown', start, index);
check('plan md days', plan.length === 3, J(plan.map((d) => d.label)));
check('plan md monday key', plan[0]?.dayKey === '2026-12-14' && plan[0].items.length === 3, J(plan[0]));
check('plan md servings', plan[0]?.items[2].servings === 2 && plan[0]?.items[2].name === 'Seed Chili', J(plan[0]?.items[2]));
check('plan md lunch nutrients', plan[0]?.items[1].nutrients?.calories === 380, J(plan[0]?.items[1]));
check('plan md slot headings', plan[1]?.items[0].slotName === 'Breakfast' && plan[1]?.items[0].servings === 2, J(plan[1]?.items[0]));
check('plan md bullet split ;', plan[1]?.items.length === 3 && plan[1]?.items[2].slotName === 'Snack', J(plan[1]?.items));
check('plan md Day 3', plan[2]?.dayKey === '2026-12-15' && plan[2]?.items[0].slotName === 'Meal 2', J(plan[2]));
const single = parsePlan('Breakfast: Seed oats\nDinner: Seed salmon — 500 cal', 'text', start, index);
check('plan single day defaults to start', single.length === 1 && single[0].dayKey === '2026-12-13' && single[0].items.length === 2, J(single));

const planJSON = JSON.stringify({ days: [{ date: '2026-12-21', meals: [{ slot: 'Breakfast', name: 'Seed Shakshuka', servings: 2 }, { slot: 'Lunch', items: [{ name: 'Seed wrap', nutrition: { calories: 410, protein: 28 } }] }] }, { day: 'Tuesday', meals: ['Dinner: Seed Chili'] }] });
const pj = parsePlan(planJSON, 'json', start, index);
check('plan json days', pj.length === 2 && pj[0].dayKey === '2026-12-21' && pj[1].dayKey === '2026-12-15', J(pj.map((d) => [d.label, d.dayKey])));
check('plan json nested items', pj[0]?.items.length === 2 && pj[0]?.items[1].slotName === 'Lunch' && pj[0]?.items[1].nutrients?.calories === 410, J(pj[0]?.items));
check('plan json string item', pj[1]?.items[0].name === 'Seed Chili', J(pj[1]?.items));
const flat = parsePlan(JSON.stringify([{ date: 'Monday', slot: 'Breakfast', name: 'A', calories: 100 }, { date: 'Monday', slot: 'Lunch', name: 'B' }]), 'json', start, index);
check('plan json flat rows join', flat.length === 1 && flat[0].items.length === 2 && flat[0].items[0].nutrients?.calories === 100, J(flat));
const keyed = parsePlan(JSON.stringify({ Wednesday: [{ meal: 'Dinner', recipe: 'Seed Chili' }] }), 'json', start, index);
check('plan json keyed by day', keyed.length === 1 && keyed[0].dayKey === '2026-12-16', J(keyed));
const pc = parsePlan('date,meal,item,servings,calories,protein\n2026-12-22,Breakfast,Seed oats,1,300,10\n,Dinner,Seed Chili,2,,\n12/23,Lunch,Seed wrap,1,410,28', 'csv', start, index);
check('plan csv days', pc.length === 2 && pc[0].items.length === 2 && pc[1].dayKey === '2026-12-23', J(pc));
check('plan csv nutrients', pc[0]?.items[0].nutrients?.calories === 300 && pc[0]?.items[1].servings === 2, J(pc[0]?.items));

// Resolving onto slots, recipes and the Saved Library
const Z: Nutrients = { calories: 0, protein: 0, carbs: 0, fat: 0, fiberSoluble: 0, fiberInsoluble: 0, micros: {} };
const slots: MealSlot[] = [
  { id: 's1', profileID: 'p', name: 'Breakfast', label: 'Meal 1', defaultMinutes: 420, order: 1 },
  { id: 's2', profileID: 'p', name: 'Lunch', label: 'Meal 2', defaultMinutes: 720, order: 2 },
  { id: 's3', profileID: 'p', name: 'Dinner', label: 'Meal 3', defaultMinutes: 1080, order: 3 },
];
check('slotFor name', slotFor('dinner', slots)?.id === 's3');
check('slotFor label', slotFor('Meal 2', slots)?.id === 's2');
check('slotFor unknown → first', slotFor('Second breakfast', slots)?.id === 's1');
const numbered: MealSlot[] = [
  { id: 'n1', profileID: 'p', name: 'Meal 1', label: '', defaultMinutes: 420, order: 1 },
  { id: 'n2', profileID: 'p', name: 'Meal 2', label: '', defaultMinutes: 1080, order: 2 },
];
check('numbered breakfast → first', slotFor('Breakfast', numbered)?.id === 'n1');
check('numbered lunch → second', slotFor('Lunch', numbered)?.id === 'n2');
check('numbered dinner → last when only 2', slotFor('Dinner', numbered)?.id === 'n2');
check('numbered snack → last', slotFor('Snacks', numbered)?.id === 'n2');
check('numbered Meal 2 by name', slotFor('meal 2', numbered)?.id === 'n2');
check('numbered unknown → first', slotFor('Pre-workout', numbered)?.id === 'n1');
const three: MealSlot[] = [1, 2, 3].map((i) => ({ id: `t${i}`, profileID: 'p', name: `Meal ${i}`, label: '', defaultMinutes: 300 * i, order: i - 1 }));
check('3 numbered: lunch → Meal 2', slotFor('Lunch', three)?.id === 't2');
check('3 numbered: dinner → Meal 3', slotFor('Dinner', three)?.id === 't3');
// Demo profile: three numbered slots plus two sample slots sharing order values.
const mixed: MealSlot[] = [
  ...three,
  { id: 'x1', profileID: 'p', name: 'Sample meal 1', label: 'Pre-Shift', defaultMinutes: 390, order: 1 },
  { id: 'x2', profileID: 'p', name: 'Sample meal 2', label: 'Post-Shift', defaultMinutes: 1155, order: 2 },
];
check('mixed: breakfast → first slot', slotFor('Breakfast', mixed)?.id === 't1');
check('mixed: lunch → middle slot, not a sample slot', slotFor('Lunch', mixed)?.id === 't2');
check('mixed: dinner → last slot', slotFor('Dinner', mixed)?.id === 'x2');
const recipe = { id: 'seed-rc', profileID: 'p', name: 'Seed Chili', ingredients: [], servings: 6, createdAt: '', updatedAt: '' } as Recipe;
const saved = [{ ...Z, id: 'seed-sv', profileID: 'p', name: 'Seed overnight oats', calories: 350 }] as SavedMeal[];
const resolved = resolvePlan(plan, { slots, recipes: [recipe], saved, recipeNutrients: () => ({ ...Z, calories: 420 }), empty: Z });
check('resolve count', resolved.length === 7, String(resolved.length));
check('resolve saved match', resolved[0]?.sourceKind === 'preset' && resolved[0]?.savedID === 'seed-sv' && resolved[0]?.nutrients.calories === 350, J(resolved[0]));
check('resolve text nutrients', resolved[1]?.sourceKind === 'manual' && resolved[1]?.nutrients.calories === 380 && resolved[1]?.slotID === 's2', J(resolved[1]));
check('resolve recipe', resolved[2]?.sourceKind === 'recipe' && resolved[2]?.recipeID === 'seed-rc' && resolved[2]?.nutrients.calories === 420 && resolved[2]?.servings === 2 && resolved[2]?.slotID === 's3', J(resolved[2]));
check('resolve no nutrition', resolved.some((r) => r.matchedBy === 'No nutrition'));
check('resolve Meal 2 label', resolved[6]?.slotID === 's2', J(resolved[6]));
check('resolve skips unknown days', resolvePlan([{ label: 'Someday', items: [{ name: 'x', servings: 1 }] }], { slots, recipes: [], saved: [], recipeNutrients: () => Z, empty: Z }).length === 0);

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
