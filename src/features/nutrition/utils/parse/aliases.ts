import type { MicroDef } from '@/features/nutrition/types/nutrition';
import type { ParseTarget } from '@/features/nutrition/types/parse';
import { MICROS } from '@/features/nutrition/utils/metric-catalog';

/** salt → sodium, folic acid → µg DFE, net carbs → a note only. */
export type Special = 'salt' | 'folic' | 'net';

export interface AliasEntry {
  alias: string;
  key: string;
  special?: Special;
  /** Came from the user's own "Map to…" choice. */
  custom?: boolean;
}

export interface SymbolEntry {
  symbol: string;
  key: string;
}

export interface LabelHit {
  key: string;
  special?: Special;
  start: number;
  end: number;
  /** Matched by spelling distance or a one-letter symbol, so the reading is a guess. */
  inferred: boolean;
}

export const MACRO_TARGETS: ParseTarget[] = [
  { key: 'calories', kind: 'macro', label: 'Calories', unit: 'kcal' },
  { key: 'protein', kind: 'macro', label: 'Protein', unit: 'g' },
  { key: 'fat', kind: 'macro', label: 'Total fat', unit: 'g' },
  { key: 'carbs', kind: 'macro', label: 'Total carbs', unit: 'g' },
  { key: 'fiberTotal', kind: 'macro', label: 'Fiber', unit: 'g' },
  { key: 'fiberSoluble', kind: 'macro', label: 'Soluble fiber', unit: 'g' },
  { key: 'fiberInsoluble', kind: 'macro', label: 'Insoluble fiber', unit: 'g' },
];

const MACRO_ALIASES: Record<string, string[]> = {
  calories: ['calories', 'calorie', 'energy', 'énergie', 'energie', 'cals', 'energy value'],
  protein: ['protein', 'proteins', 'prot', 'protéines', 'proteines', 'total protein'],
  fat: ['fat', 'fats', 'total fat', 'total fats', 'total lipid', 'lipides', 'lipids', 'total lipid (fat)', 'fat, total'],
  carbs: [
    'carbs', 'carb', 'total carbs', 'total carb', 'carbohydrate', 'carbohydrates', 'total carbohydrate',
    'total carbohydrates', 'carbohydrate, by difference', 'glucides', 'total carbohydrate (g)',
  ],
  fiberTotal: ['fiber', 'fibre', 'fibers', 'fibres', 'dietary fiber', 'dietary fibre', 'total fiber', 'total dietary fiber', 'fiber, total dietary'],
  fiberSoluble: ['soluble fiber', 'soluble fibre', 'soluble dietary fiber'],
  fiberInsoluble: ['insoluble fiber', 'insoluble fibre', 'insoluble dietary fiber'],
};

const MICRO_EXTRAS: Record<string, string[]> = {
  vitamin_d: ['vitamin d3', 'vitamin d2', 'd2', 'vitamin d (d3)', 'vitamine d'],
  iron: ['fer'],
  cholesterol: ['cholestérol'],
  sat_fat: ['saturates', 'saturated fats', 'saturés', 'satures', 'saturated fatty acids', 'fatty acids, total saturated'],
  trans_fat: ['trans fats', 'trans fatty acids'],
  mono_fat: ['monounsaturates', 'monounsaturated', 'fatty acids, total monounsaturated'],
  poly_fat: ['polyunsaturates', 'polyunsaturated', 'fatty acids, total polyunsaturated'],
  total_sugar: ['sucres', 'total sugar', 'sugars, total'],
  added_sugar: ['added', 'incl added sugars', 'sucres ajoutés'],
  sugar_alcohol: ['sugar alcohol (polyols)'],
  omega3: ['omega-3 fatty acids', 'omega 3 fatty acids'],
  b9: ['folate dfe', 'folate, dfe', 'vitamine b9'],
  vitamin_c: ['vitamine c'],
  vitamin_a: ['vitamine a'],
  potassium: ['potassium, k'],
  sodium: ['sodium, na'],
  calcium: ['calcium, ca'],
  magnesium: ['magnesium, mg'],
};

const SPECIALS: AliasEntry[] = [
  { alias: 'salt', key: 'sodium', special: 'salt' },
  { alias: 'sel', key: 'sodium', special: 'salt' },
  { alias: 'folic acid', key: 'b9', special: 'folic' },
  { alias: 'net carbs', key: 'carbs', special: 'net' },
  { alias: 'net carb', key: 'carbs', special: 'net' },
  { alias: 'net carbohydrate', key: 'carbs', special: 'net' },
  { alias: 'net carbohydrates', key: 'carbs', special: 'net' },
];

/** Catalog aliases that are really units or qualifiers printed after an amount. */
const NOT_LABELS = new Set(['rae', 'dfe', 'mg mineral', 'cal', 'kcal', 'folic acid', 'salt sodium']);

const isSymbolAlias = (a: string) => /^[a-z]{1,2}$/.test(a);
const asSymbol = (a: string) => a[0].toUpperCase() + a.slice(1);

export interface AliasIndex {
  words: AliasEntry[];
  symbols: SymbolEntry[];
  targets: ParseTarget[];
}

/** Every label the parser knows: catalog aliases, extras, custom micros and the user's own mappings. */
export function buildAliasIndex(customMicros: MicroDef[] = [], userAliases: Record<string, string> = {}): AliasIndex {
  const words: AliasEntry[] = [...SPECIALS];
  const symbols: SymbolEntry[] = [{ symbol: 'Mg', key: 'magnesium' }];
  for (const [key, list] of Object.entries(MACRO_ALIASES)) for (const alias of list) words.push({ alias, key });
  for (const m of MICROS) {
    if (m.derived) continue;
    const all = new Set([...m.aliases, m.label.toLowerCase(), ...(MICRO_EXTRAS[m.key] ?? [])]);
    for (const a of all) {
      if (NOT_LABELS.has(a)) continue;
      if (isSymbolAlias(a)) {
        symbols.push({ symbol: asSymbol(a), key: m.key });
        continue;
      }
      words.push({ alias: a, key: m.key });
    }
  }
  for (const c of customMicros) words.push({ alias: c.label.toLowerCase(), key: c.key });
  for (const [alias, key] of Object.entries(userAliases)) words.push({ alias: alias.toLowerCase(), key, custom: true });
  // Longest first, so "added sugars" beats "sugars" and "vitamin b12" beats "vitamin b1".
  words.sort((a, b) => b.alias.length - a.alias.length || (a.custom ? -1 : 1));
  const targets: ParseTarget[] = [
    ...MACRO_TARGETS,
    ...MICROS.filter((m) => !m.derived).map((m) => ({ key: m.key, kind: 'micro' as const, label: m.label, unit: m.unit })),
    ...customMicros.map((c) => ({ key: c.key, kind: 'micro' as const, label: c.label, unit: c.unit })),
  ];
  return { words, symbols, targets };
}

const LETTER = /[A-Za-zÀ-ÖØ-öø-ÿ]/;

/** Every word label in a line, left to right, longest match at each position. */
export function findLabels(text: string, index: AliasIndex): LabelHit[] {
  const lower = text.toLowerCase();
  const hits: LabelHit[] = [];
  for (let i = 0; i < lower.length; i++) {
    const prev = lower[i - 1];
    if (prev !== undefined && (LETTER.test(prev) || /\d/.test(prev))) continue;
    const hit = index.words.find((w) => {
      if (!lower.startsWith(w.alias, i)) return false;
      const after = lower[i + w.alias.length];
      if (after === undefined) return true;
      if (LETTER.test(after)) return false;
      return !(/\d$/.test(w.alias) && /\d/.test(after));
    });
    if (!hit) continue;
    hits.push({ key: hit.key, special: hit.special, start: i, end: i + hit.alias.length, inferred: false });
    i += hit.alias.length - 1;
  }
  return hits;
}

/**
 * An element symbol at the very start of a segment, and only when an amount follows: "Mg 400 mg"
 * is magnesium, while the "mg" after 400 stays a unit. Case-sensitive.
 */
export function symbolAtStart(text: string, index: AliasIndex): LabelHit | undefined {
  const m = text.match(/^([A-Z][a-z]?)\b(?:\s*\([^)]*\))?\s*[:=]?\s*(?=[<~≈]?\s*\d)/);
  if (!m) return undefined;
  const sym = index.symbols.find((s) => s.symbol === m[1]);
  if (!sym) return undefined;
  return { key: sym.key, start: 0, end: m[1].length, inferred: m[1].length === 1 };
}

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

const OCR_VARIANTS = (s: string) => [s, s.replace(/rn/g, 'm'), s.replace(/l/g, 'i'), s.replace(/rn/g, 'm').replace(/l/g, 'i'), s.replace(/vv/g, 'w'), s.replace(/0/g, 'o'), s.replace(/1/g, 'l')];

/**
 * A misspelt or misread label ("Calorles", "Sodiurn"): within one edit of an alias of six letters
 * or more, also trying common OCR swaps. Flagged inferred.
 */
export function fuzzyLabel(label: string, index: AliasIndex): LabelHit | undefined {
  const clean = label.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[:=]/g, ' ').replace(/\s+/g, ' ').trim();
  if (clean.length < 5) return undefined;
  const words = clean.split(' ');
  for (let n = Math.min(words.length, 4); n >= 1; n--) {
    const candidate = words.slice(0, n).join(' ');
    if (candidate.length < 5) continue;
    for (const v of new Set(OCR_VARIANTS(candidate))) {
      const exact = index.words.find((w) => w.alias === v);
      const hit = exact ?? index.words.find((w) => w.alias.length >= 6 && editDistance(v, w.alias, 1) <= 1);
      if (hit) return { key: hit.key, special: hit.special, start: 0, end: candidate.length, inferred: true };
    }
  }
  return undefined;
}

/** Label boilerplate: removed from a line before it is read. */
export const IGNORE_PATTERNS: RegExp[] = [
  /calories from (?:saturated )?fat\s*[:=]?\s*\d*/gi,
  /fat cal\.?\s*\d*/gi,
  /%\s*daily values?\s*\*?/gi,
  /\*?\s*%\s*valeur quotidienne\s*\*?/gi,
  /daily values? not established\.?/gi,
  /percent daily values? (?:are|is) based.*$/gi,
  /the %\s*daily value.*$/gi,
  /not a significant source of.*$/gi,
  /reference intake of an average adult.*$/gi,
  /\b(?:5|15)% or (?:less|more) is a (?:little|lot)\b.*$/gi,
  /\b(?:5|15)\s?% ou (?:moins|plus) c'est (?:peu|beaucoup)\b.*$/gi,
];

/** Lines that are headings only. Matched loosely so OCR misreads still count. */
const HEADINGS = [
  'nutrition facts', 'supplement facts', 'valeur nutritive', 'nutrition facts valeur nutritive', 'nutrition information',
  'nutritional information', 'nutrition declaration', 'typical values', 'nutrient', 'nutrients', 'amount', 'value',
  'nutrition', 'macros', 'micros', 'vitamins', 'minerals', 'vitamins and minerals', 'nutrient amount', 'nutrient amount dv',
  'nutrient value', 'nutrition facts per serving', 'estimated macros', 'macros per serving', 'summary', 'totals', 'total',
];

export function isHeading(text: string): boolean {
  const t = text.toLowerCase().replace(/[^a-zà-öø-ÿ\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (t === '') return true;
  return HEADINGS.some((h) => t === h || (h.length >= 10 && editDistance(t, h, 2) <= 2));
}
