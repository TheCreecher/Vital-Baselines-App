/**
 * One on-device table of written variants → one canonical term, for nutrient labels and units.
 * Matching ignores case, and treats periods, hyphens, slashes and runs of spaces as one space,
 * so "fl. oz.", "fl-oz" and "fl oz" are the same term, and "Sat. Fat" is saturated fat.
 * Plain lookups only: the same text always gives the same answer.
 */

/** Lower case, periods / hyphens / slashes / underscores → one space, apostrophes dropped, µ unified. */
export function normalizeTerm(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/μ/g, 'µ')
    .replace(/['’]/g, '')
    .replace(/[.\-–_/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Nutrient keys as the app stores them, plus net carbs, which is read as a note on carbs. */
export type NutrientTerm =
  | 'calories' | 'protein' | 'carbs' | 'net_carbs' | 'fat' | 'sat_fat' | 'cholesterol' | 'sodium'
  | 'potassium' | 'calcium' | 'iron' | 'fiberTotal' | 'total_sugar' | 'added_sugar';

export const NUTRIENT_VARIANTS: Record<NutrientTerm, string[]> = {
  calories: ['cal', 'cals', 'kcal', 'kcals', 'kilocalorie', 'kilocalories', 'calorie', 'calories'],
  protein: ['prot', 'pro', 'protein', 'proteins'],
  carbs: ['carb', 'carbs', 'carbohydrate', 'carbohydrates', 'total carb', 'total carbs', 'total carbohydrate', 'total carbohydrates'],
  net_carbs: ['net carb', 'net carbs', 'net carbohydrate', 'net carbohydrates'],
  fat: ['fat', 'fats', 'total fat', 'total fats'],
  sat_fat: ['sat fat', 'sat fats', 'saturated', 'saturated fat', 'saturated fats'],
  cholesterol: ['chol', 'cholesterol'],
  sodium: ['sod', 'sodium'],
  potassium: ['pot', 'potassium'],
  calcium: ['calc', 'calcium'],
  iron: ['fe', 'iron'],
  fiberTotal: ['fib', 'fiber', 'fibre', 'fibers', 'fibres'],
  total_sugar: ['sug', 'sugar', 'sugars', 'total sugar', 'total sugars'],
  added_sugar: ['added sugar', 'added sugars'],
};

/**
 * Abbreviations that are also everyday words ("pot roast", "pro bar", "calc"). They count as a
 * label only next to an amount: "760mg pot", "pot: 760 mg".
 */
export const SHORT_NUTRIENT_VARIANTS = new Set(['pro', 'pot', 'sod', 'calc', 'fib', 'sug', 'fe', 'cal', 'cals']);

/** Unit keys: printed nutrient units, kitchen mass and volume, and count words. */
export type UnitTerm =
  | 'kcal' | 'kj' | 'iu' | 'mcg' | 'mg' | 'g' | 'kg' | 'oz' | 'lb'
  | 'ml' | 'l' | 'tsp' | 'tbsp' | 'cup' | 'floz' | 'pint' | 'quart' | 'gallon'
  | 'can' | 'package' | 'slice' | 'piece' | 'serving';

interface UnitInfo {
  variants: string[];
  /** Shown after 1 or less ("1 can", "1/2 cup"). */
  one: string;
  /** Shown after more than 1 ("2 cans"). Symbols stay the same ("2 g", "3 tbsp"). */
  many: string;
}

export const UNIT_VARIANTS: Record<UnitTerm, UnitInfo> = {
  kcal: { variants: ['kcal', 'kcals', 'cal', 'cals', 'calorie', 'calories', 'kilocalorie', 'kilocalories'], one: 'kcal', many: 'kcal' },
  kj: { variants: ['kj', 'kilojoule', 'kilojoules'], one: 'kJ', many: 'kJ' },
  iu: { variants: ['iu'], one: 'IU', many: 'IU' },
  mcg: { variants: ['mcg', 'µg', 'ug', 'microgram', 'micrograms'], one: 'µg', many: 'µg' },
  mg: { variants: ['mg', 'mgs', 'milligram', 'milligrams'], one: 'mg', many: 'mg' },
  g: { variants: ['g', 'gs', 'gr', 'gm', 'gms', 'gram', 'grams'], one: 'g', many: 'g' },
  kg: { variants: ['kg', 'kgs', 'kilo', 'kilos', 'kilogram', 'kilograms'], one: 'kg', many: 'kg' },
  oz: { variants: ['oz', 'ozs', 'ounce', 'ounces'], one: 'oz', many: 'oz' },
  lb: { variants: ['lb', 'lbs', 'pound', 'pounds'], one: 'lb', many: 'lb' },
  ml: { variants: ['ml', 'mls', 'milliliter', 'milliliters', 'millilitre', 'millilitres'], one: 'ml', many: 'ml' },
  l: { variants: ['l', 'ls', 'liter', 'liters', 'litre', 'litres'], one: 'L', many: 'L' },
  tsp: { variants: ['tsp', 'tsps', 'teaspoon', 'teaspoons'], one: 'tsp', many: 'tsp' },
  tbsp: { variants: ['tbsp', 'tbsps', 'tbs', 'tbl', 'tbls', 'tblsp', 'tblsps', 'tablespoon', 'tablespoons'], one: 'tbsp', many: 'tbsp' },
  cup: { variants: ['cup', 'cups'], one: 'cup', many: 'cups' },
  floz: { variants: ['fl oz', 'fl ozs', 'floz', 'fluid ounce', 'fluid ounces', 'fluid oz'], one: 'fl oz', many: 'fl oz' },
  pint: { variants: ['pt', 'pts', 'pint', 'pints'], one: 'pint', many: 'pints' },
  quart: { variants: ['qt', 'qts', 'quart', 'quarts'], one: 'quart', many: 'quarts' },
  gallon: { variants: ['gal', 'gals', 'gallon', 'gallons'], one: 'gallon', many: 'gallons' },
  can: { variants: ['can', 'cans'], one: 'can', many: 'cans' },
  package: { variants: ['pkg', 'pkgs', 'pack', 'packs', 'package', 'packages'], one: 'package', many: 'packages' },
  slice: { variants: ['slice', 'slices'], one: 'slice', many: 'slices' },
  piece: { variants: ['pc', 'pcs', 'piece', 'pieces'], one: 'piece', many: 'pieces' },
  serving: { variants: ['serving', 'servings'], one: 'serving', many: 'servings' },
};

export const COUNT_TERMS: UnitTerm[] = ['can', 'package', 'slice', 'piece', 'serving'];

function invert<K extends string>(table: Record<K, string[]>): Map<string, K> {
  const out = new Map<string, K>();
  for (const key of Object.keys(table) as K[]) for (const v of table[key]) out.set(normalizeTerm(v), key);
  return out;
}

const NUTRIENT_LOOKUP = invert(NUTRIENT_VARIANTS);
const UNIT_LOOKUP = invert(Object.fromEntries(Object.entries(UNIT_VARIANTS).map(([k, v]) => [k, (v as UnitInfo).variants])) as Record<UnitTerm, string[]>);

/** "Sat. Fat" → sat_fat, "Total Carbohydrates" → carbs, "kcals" → calories; undefined when not one of the table's terms. */
export function canonicalNutrient(raw: string): NutrientTerm | undefined {
  return NUTRIENT_LOOKUP.get(normalizeTerm(raw));
}

/** "fl. oz." → floz, "Tablespoons" → tbsp, "cans" → can, "pkg" → package; undefined when not a known unit. */
export function canonicalUnit(raw: string): UnitTerm | undefined {
  return UNIT_LOOKUP.get(normalizeTerm(raw));
}

/** The unit written for a quantity: "1 can", "2 cans", "1/2 cup", "3 cups", "2 tbsp". Unknown words get a plain English plural. */
export function unitForQuantity(unit: string, quantity: number | undefined): string {
  const key = canonicalUnit(unit);
  const plural = quantity !== undefined && quantity > 1;
  if (key) return plural ? UNIT_VARIANTS[key].many : UNIT_VARIANTS[key].one;
  return plural ? pluralWord(unit) : singularWord(unit);
}

/** Size words used as a count ("2 large eggs") never take a plural. */
const SAME_BOTH = new Set(['large', 'medium', 'small', 'whole', 'extra large', 'jumbo']);
const IRREGULAR: Record<string, string> = { loaf: 'loaves', leaf: 'leaves', half: 'halves', knife: 'knives' };

/** "clove" → "cloves", "bunch" → "bunches", "berry" → "berries", "loaf" → "loaves". Already-plural words stay. */
export function pluralWord(word: string): string {
  const w = word.trim();
  const low = w.toLowerCase();
  if (SAME_BOTH.has(low)) return w;
  if (IRREGULAR[low]) return IRREGULAR[low];
  if (w === '' || /[^A-Za-z]/.test(w) || w.length <= 2) return w;
  if (/(?:[^s]s|ss)$/i.test(w) && !/ss$/i.test(w)) return w;
  if (/(?:ch|sh|ss|x|z)$/i.test(w)) return `${w}es`;
  if (/[^aeiou]y$/i.test(w)) return `${w.slice(0, -1)}ies`;
  return `${w}s`;
}

/** "cloves" → "clove", "bunches" → "bunch", "berries" → "berry". */
export function singularWord(word: string): string {
  const w = word.trim();
  const back = Object.entries(IRREGULAR).find(([, many]) => many === w.toLowerCase());
  if (back) return back[0];
  if (w.length <= 3 || /[^A-Za-z]/.test(w)) return w;
  if (/ies$/i.test(w)) return `${w.slice(0, -3)}y`;
  if (/(?:ches|shes|sses|xes|zes)$/i.test(w)) return w.slice(0, -2);
  if (/s$/i.test(w) && !/(?:ss|us)$/i.test(w)) return w.slice(0, -1);
  return w;
}

/**
 * A regex source for a unit printed right after an amount on a nutrition label, longest spellings
 * first so "kcals" is read whole. Spaces, periods and hyphens inside a unit are flexible ("fl. oz", "fl-oz").
 */
export const PRINTED_UNIT_SRC = [
  'kilocalories?', 'kilojoules?', 'kcals?', 'kj', 'calories', 'calorie', 'cals?',
  'micrograms?', 'mcg', 'µg', 'μg', 'ug', 'milligrams?', 'mgs?', 'grams?', 'gms?', 'gr', 'g', 'iu',
  'millilit(?:er|re)s?', 'mls?', 'fl[.\\s-]*oz\\.?', 'fluid\\s+ounces?', '%',
].join('|');

/** Energy units after an amount ("480 cal", "480 kcals", "2000 kJ"). */
export const ENERGY_UNIT_SRC = 'kilocalories?|kilojoules?|kcals?|kj|calories|calorie|cals?';

/** The label the nutrition reader expects for each term. */
export const NUTRIENT_LABEL: Record<NutrientTerm, string> = {
  calories: 'Calories', protein: 'Protein', carbs: 'Total carbs', net_carbs: 'Net carbs', fat: 'Total fat',
  sat_fat: 'Saturated fat', cholesterol: 'Cholesterol', sodium: 'Sodium', potassium: 'Potassium', calcium: 'Calcium',
  iron: 'Iron', fiberTotal: 'Fiber', total_sugar: 'Total sugars', added_sugar: 'Added sugars',
};

/**
 * A table column or JSON key that names a nutrient: "Sat. Fat (g)", "sodium_mg", "kcals", "Pro".
 * Returns the term and the unit the header carries, or undefined.
 */
export function nutrientHeader(raw: string): { term: NutrientTerm; unit?: string } | undefined {
  const t = raw.trim();
  const bracket = t.match(/^(.*?)\s*[([]\s*([a-zµμ%]+)\s*[)\]]\s*$/i);
  const suffix = t.match(/^(.*?)[_\s]+(g|mg|mcg|µg|ug|kcal|kj)$/i);
  const [name, unit] = bracket ? [bracket[1], bracket[2]] : suffix ? [suffix[1], suffix[2]] : [t, undefined];
  const camel = name.replace(/([a-z])([A-Z])/g, '$1 $2');
  const term = canonicalNutrient(camel);
  if (!term) return undefined;
  return { term, unit: unit?.toLowerCase() };
}

/** "Sat. Fat (g)" + "3" → "Saturated fat: 3 g", ready for the nutrition reader; undefined when the header is not a nutrient. */
export function nutrientHeaderLine(header: string, value: string): string | undefined {
  const h = nutrientHeader(header);
  if (!h || value.trim() === '') return undefined;
  const v = value.trim();
  const unit = h.unit && /^[<~≈]?\s*\d+(?:\.\d+)?$/.test(v) && h.term !== 'calories' ? ` ${h.unit}` : '';
  return `${NUTRIENT_LABEL[h.term]}: ${v}${unit}`;
}
