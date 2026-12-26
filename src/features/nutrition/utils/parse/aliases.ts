import type { MicroDef } from '@/features/nutrition/types/nutrition';
import type { ParseTarget } from '@/features/nutrition/types/parse';
import { MICROS } from '@/features/nutrition/utils/metric-catalog';
import { NUTRIENT_VARIANTS, type NutrientTerm, normalizeTerm, SHORT_NUTRIENT_VARIANTS } from '@/lib/text-equivalents';

/** salt → sodium, folic acid → µg DFE, net carbs → a note only. */
export type Special = 'salt' | 'folic' | 'net';

export interface AliasEntry {
  alias: string;
  key: string;
  special?: Special;
  /** Came from the user's own "Map to…" choice. */
  custom?: boolean;
  /** An abbreviation that is also a plain word ("pot", "pro"): a label only next to an amount. */
  short?: boolean;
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

/** Energy units are read after an amount, not as labels ("480 cal"). */
const ENERGY_WORDS = new Set(['cal', 'cals', 'kcal', 'kcals', 'kilocalorie', 'kilocalories']);

/** The shared equivalence table as alias entries: "sat fat", "sod", "total carbohydrates", "added sugar". */
function equivalentEntries(): AliasEntry[] {
  const out: AliasEntry[] = [];
  for (const [term, list] of Object.entries(NUTRIENT_VARIANTS) as [NutrientTerm, string[]][]) {
    for (const v of list) {
      const alias = normalizeTerm(v);
      if (ENERGY_WORDS.has(alias)) continue;
      const short = SHORT_NUTRIENT_VARIANTS.has(alias) ? true : undefined;
      if (term === 'net_carbs') out.push({ alias, key: 'carbs', special: 'net' });
      else out.push({ alias, key: term, short });
    }
  }
  return out;
}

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
  const known = new Set(words.map((w) => w.alias));
  for (const e of equivalentEntries()) if (!known.has(e.alias)) words.push(e);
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
/** Characters that join the words of a label: "sat. fat", "fl-oz", "total/carbs". */
const JOIN = /[\s.\-–/_]/;

/**
 * Where an alias written at i ends, or -1. A space, period, hyphen or slash in the alias matches
 * any run of those in the text, so "sat fat" reads "Sat. Fat" and "omega-3" reads "omega 3".
 */
function matchAlias(text: string, i: number, alias: string): number {
  if (text[i] !== alias[0]) return -1;
  let j = i;
  for (let k = 0; k < alias.length; k++) {
    if (JOIN.test(alias[k])) {
      if (!JOIN.test(text[j] ?? '')) return -1;
      while (j < text.length && JOIN.test(text[j])) j++;
      while (k + 1 < alias.length && JOIN.test(alias[k + 1])) k++;
      continue;
    }
    if (text[j] !== alias[k]) return -1;
    j++;
  }
  return j;
}

/** A short abbreviation counts only beside an amount: "760mg pot", "pot 760 mg", "pot: 760". */
function besideAmount(text: string, start: number, end: number): boolean {
  if (/\d\s*(?:[a-zµ%]{1,4}\.?)?\s*$/.test(text.slice(Math.max(0, start - 12), start))) return true;
  return /^\.?\s*[:=]?\s*[<~≈]?\s*\d/.test(text.slice(end));
}

/** Every word label in a line, left to right, longest match at each position. */
export function findLabels(text: string, index: AliasIndex): LabelHit[] {
  const lower = text.toLowerCase();
  const hits: LabelHit[] = [];
  for (let i = 0; i < lower.length; i++) {
    const prev = lower[i - 1];
    if (prev !== undefined && (LETTER.test(prev) || /\d/.test(prev))) continue;
    let end = -1;
    const hit = index.words.find((w) => {
      const e = matchAlias(lower, i, w.alias);
      if (e < 0) return false;
      const after = lower[e];
      if (after !== undefined && LETTER.test(after)) return false;
      if (after !== undefined && /\d$/.test(w.alias) && /\d/.test(after)) return false;
      if (w.short && !besideAmount(lower, i, e)) return false;
      end = e;
      return true;
    });
    if (!hit) continue;
    // A joining character the alias swallowed at its end ("fat." before a space) is not part of the label.
    while (end > i + 1 && JOIN.test(lower[end - 1])) end--;
    hits.push({ key: hit.key, special: hit.special, start: i, end, inferred: false });
    i = end - 1;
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

/**
 * Restaurant and brand names from the imported food library, mapped from the way people type
 * them (lowercase, with or without punctuation) to the chain name stored on each library row.
 */
export const BRAND_ALIASES: Record<string, string> = {
  // Fast food
  "mcdonald's": "McDonald's",
  mcdonalds: "McDonald's",
  mcd: "McDonald's",
  "mcd's": "McDonald's",
  "mickey d's": "McDonald's",
  "burger king": "Burger King",
  bk: "Burger King",
  "wendy's": "Wendy's",
  wendys: "Wendy's",
  "chick-fil-a": "Chick-fil-A",
  chickfila: "Chick-fil-A",
  "chick fil a": "Chick-fil-A",
  "taco bell": "Taco Bell",
  popeyes: "Popeyes",
  "popeye's": "Popeyes",
  kfc: "KFC",
  "kentucky fried chicken": "KFC",
  "culver's": "Culver's",
  culvers: "Culver's",
  "five guys": "Five Guys",
  sonic: "Sonic",
  "arby's": "Arby's",
  arbys: "Arby's",
  "white castle": "White Castle",
  "in-n-out": "In-N-Out",
  "in n out": "In-N-Out",
  innout: "In-N-Out",
  // Fast casual
  subway: "Subway",
  chipotle: "Chipotle",
  "panda express": "Panda Express",
  "panera bread": "Panera Bread",
  panera: "Panera Bread",
  "jersey mike's": "Jersey Mike's",
  "jersey mikes": "Jersey Mike's",
  jerseymikes: "Jersey Mike's",
  "jimmy john's": "Jimmy John's",
  "jimmy johns": "Jimmy John's",
  jimmyjohns: "Jimmy John's",
  "firehouse subs": "Firehouse Subs",
  firehouse: "Firehouse Subs",
  qdoba: "Qdoba",
  // Pizza
  "domino's": "Domino's",
  dominos: "Domino's",
  "papa john's": "Papa John's",
  "papa johns": "Papa John's",
  "little caesars": "Little Caesars",
  "pizza hut": "Pizza Hut",
  "pizza ranch": "Pizza Ranch",
  // Sit-down restaurants
  perkins: "Perkins",
  "denny's": "Denny's",
  dennys: "Denny's",
  ihop: "IHOP",
  "waffle house": "Waffle House",
  "cracker barrel": "Cracker Barrel",
  "texas roadhouse": "Texas Roadhouse",
  "outback steakhouse": "Outback Steakhouse",
  outback: "Outback Steakhouse",
  "longhorn steakhouse": "LongHorn Steakhouse",
  longhorn: "LongHorn Steakhouse",
  "chili's": "Chili's",
  chilis: "Chili's",
  "applebee's": "Applebee's",
  applebees: "Applebee's",
  "buffalo wild wings": "Buffalo Wild Wings",
  bww: "Buffalo Wild Wings",
  "olive garden": "Olive Garden",
  "red lobster": "Red Lobster",
  "red robin": "Red Robin",
  "the cheesecake factory": "The Cheesecake Factory",
  "cheesecake factory": "The Cheesecake Factory",
  "p.f. chang's": "P.F. Chang's",
  "p.f. changs": "P.F. Chang's",
  "pf chang's": "P.F. Chang's",
  "pf changs": "P.F. Chang's",
  "golden corral": "Golden Corral",
  "bob evans": "Bob Evans",
  "first watch": "First Watch",
  // Coffee and breakfast
  starbucks: "Starbucks",
  "dunkin'": "Dunkin'",
  dunkin: "Dunkin'",
  "dunkin donuts": "Dunkin'",
  "tim hortons": "Tim Hortons",
  "einstein bros.": "Einstein Bros.",
  "einstein bros": "Einstein Bros.",
  "einstein bagels": "Einstein Bros.",
};

const BRAND_KEYS = Object.keys(BRAND_ALIASES).sort((a, b) => b.length - a.length);
const BRAND_BOUNDARY = /[a-z0-9]/;

/**
 * The chain a line names, matched on whole words so "subway" inside a longer word does not
 * count. Returns the canonical chain name, or undefined when no imported chain is named.
 */
export function findBrand(text: string): string | undefined {
  const lower = text.toLowerCase();
  for (const alias of BRAND_KEYS) {
    let from = 0;
    for (;;) {
      const at = lower.indexOf(alias, from);
      if (at < 0) break;
      const before = lower[at - 1];
      const after = lower[at + alias.length];
      const okBefore = before === undefined || !BRAND_BOUNDARY.test(before);
      const okAfter = after === undefined || !BRAND_BOUNDARY.test(after);
      if (okBefore && okAfter) return BRAND_ALIASES[alias];
      from = at + 1;
    }
  }
  return undefined;
}

/** Every alias that resolves to one canonical chain name. */
export function brandAliases(chain: string): string[] {
  return Object.keys(BRAND_ALIASES).filter((alias) => BRAND_ALIASES[alias] === chain);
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
