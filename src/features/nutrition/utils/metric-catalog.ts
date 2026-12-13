import type { MetricDef, MicroDef, Tier } from '@/features/nutrition/types/nutrition';

type Def = Omit<MetricDef, 'kind' | 'tier' | 'aliases'> & { tier?: Tier; aliases?: string[] };

const micro = (d: Def): MetricDef => ({ kind: 'micro', tier: 'secondary', aliases: [], ...d });
const macro = (d: Def): MetricDef => ({ kind: 'macro', tier: 'primary', aliases: [], ...d });

export const METRIC_GROUPS = [
  'Energy & macros',
  'Fats',
  'Carbs & fiber',
  'Sugars',
  'Electrolytes & minerals',
  'Trace minerals',
  'Vitamins',
  'Fluids',
  'Drinks',
] as const;

/** Macros, keyed the way the tracked-metrics selection keys them (macro:<key>). */
export const MACRO_METRICS: MetricDef[] = [
  macro({ key: 'calories', label: 'Calories', unit: 'kcal', group: 'Energy & macros', aliases: ['energy', 'kcal', 'cal', 'calories'] }),
  macro({ key: 'protein', label: 'Protein', unit: 'g', group: 'Energy & macros', aliases: ['protein', 'prot'] }),
  macro({ key: 'fat', label: 'Total fat', unit: 'g', group: 'Energy & macros', aliases: ['fat', 'total fat', 'total lipid'] }),
  macro({ key: 'carbs', label: 'Total carbs', unit: 'g', group: 'Energy & macros', aliases: ['carbs', 'total carbohydrate', 'carbohydrate', 'total carbs'] }),
  macro({ key: 'netCarbs', label: 'Net carbs', unit: 'g', group: 'Carbs & fiber', derived: true, tier: 'secondary', aliases: ['net carbs', 'net carbohydrate'] }),
  macro({ key: 'fiber', label: 'Fiber', unit: 'g', group: 'Carbs & fiber', hint: 'Total, or soluble + insoluble', aliases: ['fiber', 'fibre', 'dietary fiber', 'total fiber'] }),
];

/**
 * Every built-in micro, in catalog units. The first 17 keys are the original ones and their units
 * never change, so stored meals keep their meaning.
 */
export const MICROS: MetricDef[] = [
  micro({ key: 'vitamin_d', label: 'Vitamin D', unit: 'µg', hint: '1 µg = 40 IU', group: 'Vitamins', aliases: ['vitamin d', 'vit d', 'cholecalciferol', 'd3'] }),
  micro({ key: 'calcium', label: 'Calcium', unit: 'mg', group: 'Electrolytes & minerals', aliases: ['calcium', 'ca'] }),
  micro({ key: 'iron', label: 'Iron', unit: 'mg', group: 'Electrolytes & minerals', aliases: ['iron', 'fe'] }),
  micro({ key: 'potassium', label: 'Potassium', unit: 'mg', group: 'Electrolytes & minerals', aliases: ['potassium', 'k'] }),
  micro({ key: 'sodium', label: 'Sodium', unit: 'mg', group: 'Electrolytes & minerals', aliases: ['sodium', 'na', 'salt sodium'] }),
  micro({ key: 'magnesium', label: 'Magnesium', unit: 'mg', group: 'Electrolytes & minerals', aliases: ['magnesium', 'mg mineral'] }),
  micro({ key: 'zinc', label: 'Zinc', unit: 'mg', group: 'Trace minerals', aliases: ['zinc', 'zn'] }),
  micro({ key: 'b12', label: 'Vitamin B12', unit: 'µg', group: 'Vitamins', aliases: ['vitamin b12', 'b12', 'cobalamin', 'cyanocobalamin'] }),
  micro({ key: 'vitamin_c', label: 'Vitamin C', unit: 'mg', group: 'Vitamins', aliases: ['vitamin c', 'vit c', 'ascorbic acid'] }),
  micro({ key: 'omega3', label: 'Omega-3 (EPA + DHA)', unit: 'g', hint: '1 g = 1,000 mg', group: 'Fats', aliases: ['omega-3', 'omega 3', 'n-3'] }),
  micro({ key: 'sat_fat', label: 'Saturated fat', unit: 'g', group: 'Fats', aliases: ['saturated fat', 'sat fat', 'saturated'] }),
  micro({ key: 'mono_fat', label: 'Monounsaturated fat', unit: 'g', group: 'Fats', aliases: ['monounsaturated fat', 'mufa'] }),
  micro({ key: 'poly_fat', label: 'Polyunsaturated fat', unit: 'g', group: 'Fats', aliases: ['polyunsaturated fat', 'pufa'] }),
  micro({ key: 'trans_fat', label: 'Trans fat', unit: 'g', group: 'Fats', aliases: ['trans fat', 'trans'] }),
  micro({ key: 'cholesterol', label: 'Cholesterol', unit: 'mg', group: 'Fats', tier: 'primary', aliases: ['cholesterol', 'chol'] }),
  micro({ key: 'added_sugar', label: 'Added sugars', unit: 'g', group: 'Sugars', aliases: ['added sugars', 'added sugar', 'incl. added sugars', 'includes added sugars'] }),
  micro({ key: 'sugar_alcohol', label: 'Sugar alcohols', unit: 'g', hint: 'Total; at least the subtypes entered', group: 'Sugars', aliases: ['sugar alcohol', 'sugar alcohols', 'polyols'] }),

  micro({ key: 'omega6', label: 'Omega-6', unit: 'g', group: 'Fats', aliases: ['omega-6', 'omega 6', 'n-6', 'linoleic acid'] }),
  micro({ key: 'epa', label: 'EPA', unit: 'mg', group: 'Fats', aliases: ['epa', 'eicosapentaenoic acid'] }),
  micro({ key: 'dha', label: 'DHA', unit: 'mg', group: 'Fats', aliases: ['dha', 'docosahexaenoic acid'] }),
  micro({ key: 'ala', label: 'ALA', unit: 'g', group: 'Fats', aliases: ['ala', 'alpha-linolenic acid'] }),

  micro({ key: 'prebiotic_fiber', label: 'Prebiotic fiber', unit: 'g', group: 'Carbs & fiber', aliases: ['prebiotic fiber', 'inulin', 'chicory root fiber'] }),

  micro({ key: 'total_sugar', label: 'Total sugars', unit: 'g', group: 'Sugars', tier: 'primary', aliases: ['total sugars', 'sugars', 'sugar'] }),
  micro({ key: 'natural_sugar', label: 'Natural sugars', unit: 'g', hint: 'Total sugars minus added, when total is entered', derived: true, group: 'Sugars', aliases: ['natural sugars'] }),
  micro({ key: 'polyol_erythritol', label: 'Erythritol', unit: 'g', group: 'Sugars', aliases: ['erythritol'] }),
  micro({ key: 'polyol_allulose', label: 'Allulose', unit: 'g', group: 'Sugars', aliases: ['allulose', 'psicose'] }),
  micro({ key: 'polyol_xylitol', label: 'Xylitol', unit: 'g', group: 'Sugars', aliases: ['xylitol'] }),
  micro({ key: 'polyol_sorbitol', label: 'Sorbitol', unit: 'g', group: 'Sugars', aliases: ['sorbitol'] }),
  micro({ key: 'polyol_maltitol', label: 'Maltitol', unit: 'g', group: 'Sugars', aliases: ['maltitol'] }),
  micro({ key: 'polyol_mannitol', label: 'Mannitol', unit: 'g', group: 'Sugars', aliases: ['mannitol'] }),
  micro({ key: 'polyol_isomalt', label: 'Isomalt', unit: 'g', group: 'Sugars', aliases: ['isomalt'] }),
  micro({ key: 'polyol_lactitol', label: 'Lactitol', unit: 'g', group: 'Sugars', aliases: ['lactitol'] }),
  micro({ key: 'polyol_hsh', label: 'Hydrogenated starch hydrolysates', unit: 'g', group: 'Sugars', aliases: ['hsh', 'hydrogenated starch hydrolysates', 'polyglycitol'] }),

  micro({ key: 'phosphorus', label: 'Phosphorus', unit: 'mg', group: 'Electrolytes & minerals', aliases: ['phosphorus', 'p'] }),
  micro({ key: 'chloride', label: 'Chloride', unit: 'mg', group: 'Electrolytes & minerals', aliases: ['chloride', 'cl'] }),

  micro({ key: 'copper', label: 'Copper', unit: 'mg', group: 'Trace minerals', aliases: ['copper', 'cu'] }),
  micro({ key: 'manganese', label: 'Manganese', unit: 'mg', group: 'Trace minerals', aliases: ['manganese', 'mn'] }),
  micro({ key: 'iodine', label: 'Iodine', unit: 'µg', group: 'Trace minerals', aliases: ['iodine', 'i'] }),
  micro({ key: 'selenium', label: 'Selenium', unit: 'µg', group: 'Trace minerals', aliases: ['selenium', 'se'] }),
  micro({ key: 'chromium', label: 'Chromium', unit: 'µg', group: 'Trace minerals', aliases: ['chromium', 'cr'] }),
  micro({ key: 'molybdenum', label: 'Molybdenum', unit: 'µg', group: 'Trace minerals', aliases: ['molybdenum', 'mo'] }),
  micro({ key: 'fluoride', label: 'Fluoride', unit: 'mg', group: 'Trace minerals', aliases: ['fluoride', 'f'] }),
  micro({ key: 'boron', label: 'Boron', unit: 'mg', group: 'Trace minerals', aliases: ['boron', 'b'] }),
  micro({ key: 'silicon', label: 'Silicon', unit: 'mg', group: 'Trace minerals', aliases: ['silicon', 'silica', 'si'] }),
  micro({ key: 'vanadium', label: 'Vanadium', unit: 'µg', group: 'Trace minerals', aliases: ['vanadium', 'v'] }),
  micro({ key: 'cobalt', label: 'Cobalt', unit: 'µg', group: 'Trace minerals', aliases: ['cobalt', 'co'] }),

  micro({ key: 'vitamin_a', label: 'Vitamin A', unit: 'µg', hint: 'µg RAE', group: 'Vitamins', aliases: ['vitamin a', 'vit a', 'retinol', 'rae'] }),
  micro({ key: 'vitamin_e', label: 'Vitamin E', unit: 'mg', group: 'Vitamins', aliases: ['vitamin e', 'vit e', 'tocopherol'] }),
  micro({ key: 'vitamin_k', label: 'Vitamin K', unit: 'µg', hint: 'Total; at least K1 + K2', group: 'Vitamins', aliases: ['vitamin k', 'vit k'] }),
  micro({ key: 'vitamin_k1', label: 'Vitamin K1', unit: 'µg', group: 'Vitamins', aliases: ['vitamin k1', 'phylloquinone'] }),
  micro({ key: 'vitamin_k2', label: 'Vitamin K2', unit: 'µg', group: 'Vitamins', aliases: ['vitamin k2', 'menaquinone', 'mk-7'] }),
  micro({ key: 'b1', label: 'Vitamin B1 (thiamin)', unit: 'mg', group: 'Vitamins', aliases: ['thiamin', 'thiamine', 'vitamin b1', 'b1'] }),
  micro({ key: 'b2', label: 'Vitamin B2 (riboflavin)', unit: 'mg', group: 'Vitamins', aliases: ['riboflavin', 'vitamin b2', 'b2'] }),
  micro({ key: 'b3', label: 'Vitamin B3 (niacin)', unit: 'mg', group: 'Vitamins', aliases: ['niacin', 'vitamin b3', 'b3'] }),
  micro({ key: 'b5', label: 'Vitamin B5 (pantothenic acid)', unit: 'mg', group: 'Vitamins', aliases: ['pantothenic acid', 'vitamin b5', 'b5'] }),
  micro({ key: 'b6', label: 'Vitamin B6', unit: 'mg', group: 'Vitamins', aliases: ['vitamin b6', 'b6', 'pyridoxine'] }),
  micro({ key: 'b7', label: 'Vitamin B7 (biotin)', unit: 'µg', group: 'Vitamins', aliases: ['biotin', 'vitamin b7', 'b7'] }),
  micro({ key: 'b9', label: 'Folate (B9)', unit: 'µg', hint: 'µg DFE', group: 'Vitamins', aliases: ['folate', 'folic acid', 'vitamin b9', 'b9', 'dfe'] }),
  micro({ key: 'choline', label: 'Choline', unit: 'mg', group: 'Vitamins', aliases: ['choline'] }),

  micro({ key: 'water', label: 'Water in food', unit: 'fl oz', group: 'Fluids', aliases: ['water'] }),
  micro({ key: 'caffeine', label: 'Caffeine', unit: 'mg', group: 'Drinks', aliases: ['caffeine', 'caffeine content'] }),
  micro({ key: 'alcohol', label: 'Alcohol', unit: 'g', group: 'Drinks', aliases: ['alcohol', 'ethanol', 'alcohol grams'] }),
];

export const POLYOL_KEYS = MICROS.filter((m) => m.key.startsWith('polyol_')).map((m) => m.key);

/** Keys where going over the number is the thing to watch, so the target reads as a ceiling. */
export const LIMIT_KEYS = new Set(['sodium', 'sat_fat', 'trans_fat', 'cholesterol', 'added_sugar', 'sugar_alcohol']);

/** The six core Primary metrics plus Calories, the energy gauge. Every other metric starts Secondary. */
export const CORE_PRIMARY = ['macro:calories', 'macro:protein', 'macro:fat', 'macro:carbs', 'macro:fiber', 'micro:cholesterol', 'micro:total_sugar'] as const;

/**
 * The defaults before Phase 2, kept so the upgrade can write each profile's tiers out explicitly
 * before the defaults change. Nothing a person already sees moves.
 */
export const LEGACY_PRIMARY = new Set([
  'macro:calories', 'macro:protein', 'macro:fat', 'macro:carbs', 'macro:netCarbs', 'macro:fiber',
  'micro:calcium', 'micro:potassium', 'micro:sodium', 'micro:magnesium', 'micro:cholesterol',
  'micro:added_sugar', 'micro:sugar_alcohol', 'micro:total_sugar', 'micro:natural_sugar',
]);

/** Every catalog selection key, macros first. */
export const CATALOG_KEYS = [...MACRO_METRICS.map((m) => `macro:${m.key}`), ...MICROS.map((m) => `micro:${m.key}`)];

/** Catalog default tier for a selection key (macro:x / micro:x). Custom micros start as Secondary. */
export function defaultTier(key: string): Tier {
  const [kind, k] = key.split(':');
  const list = kind === 'macro' ? MACRO_METRICS : MICROS;
  return list.find((m) => m.key === k)?.tier ?? 'secondary';
}

/** Find a catalog entry by a label as printed ("Total Sugars", "Incl. Added Sugars"). */
export function findByAlias(text: string, extra: MicroDef[] = []): MetricDef | MicroDef | undefined {
  const t = text.trim().toLowerCase();
  const all = [...MACRO_METRICS, ...MICROS];
  return all.find((m) => m.aliases.includes(t) || m.label.toLowerCase() === t) ?? extra.find((m) => m.label.toLowerCase() === t);
}
