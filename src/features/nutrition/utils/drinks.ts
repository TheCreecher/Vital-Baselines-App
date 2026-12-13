import type { DrinkExtras, DrinkInfo, DrinkKind, Nutrients } from '@/features/nutrition/types/nutrition';
import type { AliasIndex } from '@/features/nutrition/utils/parse/aliases';

export const ML_PER_OZ = 29.5735;
/** g/mL of ethanol, used for the alcohol-grams estimate from ABV. */
const ETHANOL_DENSITY = 0.789;
/** Drinks never sit in a meal slot; this id keeps them out of every slot card. */
export const DRINK_SLOT = 'drinks';
export const DEFAULT_WATER_TARGET_OZ = 64;

export const DRINK_KINDS: { id: DrinkKind; label: string; waterBased: boolean; icon: string }[] = [
  { id: 'water', label: 'Water', waterBased: true, icon: 'cup-water' },
  { id: 'sparkling', label: 'Sparkling / seltzer', waterBased: true, icon: 'shimmer' },
  { id: 'flavored_water', label: 'Flavored water', waterBased: true, icon: 'water-plus-outline' },
  { id: 'water_based', label: 'Other water-based', waterBased: true, icon: 'water-outline' },
  { id: 'coffee_tea', label: 'Coffee / tea', waterBased: false, icon: 'coffee-outline' },
  { id: 'soda', label: 'Soda', waterBased: false, icon: 'bottle-soda-outline' },
  { id: 'sports_energy', label: 'Sports / energy', waterBased: false, icon: 'lightning-bolt-outline' },
  { id: 'juice', label: 'Juice', waterBased: false, icon: 'fruit-citrus' },
  { id: 'mixer', label: 'Mixer', waterBased: false, icon: 'glass-cocktail' },
  { id: 'alcohol', label: 'Alcoholic', waterBased: false, icon: 'glass-wine' },
  { id: 'other', label: 'Other', waterBased: false, icon: 'cup-outline' },
];

export const kindDef = (k: DrinkKind) => DRINK_KINDS.find((d) => d.id === k) ?? DRINK_KINDS[DRINK_KINDS.length - 1];

// Checked in order: "hard seltzer" is alcoholic before it is sparkling, "tonic water" a mixer before it is water.
const KIND_WORDS: [DrinkKind, RegExp][] = [
  ['alcohol', /\b(?:beer|ipa|lager|ale|stout|porter|pilsner|wine|ros[eé]|prosecco|champagne|vodka|whiske?y|bourbon|scotch|rum|gin|tequila|mezcal|brandy|cognac|liqueur|cocktail|margarita|martini|mojito|sangria|cider|hard seltzer|hard kombucha|sake|soju|spiked)\b/i],
  ['mixer', /\b(?:tonic|mixer|simple syrup|sour mix|grenadine|bitters|ginger beer)\b/i],
  ['sparkling', /\b(?:sparkling|seltzer|club soda|soda water|carbonated water|mineral water|la ?croix|bubly|perrier|topo chico|san pellegrino)\b/i],
  ['flavored_water', /\b(?:flavou?red water|infused water|water enhancer|mio|propel|vitamin ?water|fruit water)\b/i],
  ['water_based', /\b(?:electrolyte|hydration (?:mix|drink|packet)|liquid i\.?v|lmnt|oral rehydration|drink mix)\b/i],
  ['sports_energy', /\b(?:gatorade|powerade|body ?armor|sports? drink|energy drink|energy|red ?bull|monster|celsius|bang|rockstar|ghost|c4|reign|prime)\b/i],
  ['coffee_tea', /\b(?:coffee|espresso|latte|americano|cappuccino|macchiato|mocha|cold brew|tea|matcha|chai|yerba|kombucha)\b/i],
  ['soda', /\b(?:soda|pop|cola|coke|pepsi|dr\.? ?pepper|sprite|7 ?up|mountain dew|mtn dew|root beer|ginger ale|fanta|crush|sunkist|olipop|poppi|zevia)\b/i],
  ['juice', /\b(?:juice|lemonade|limeade|smoothie|nectar|coconut water|cider vinegar drink)\b/i],
  ['water', /\b(?:water|h2o)\b/i],
];

/** A neutral first guess at the drink type from its name; the person can always change it. */
export function guessKind(name: string, abv?: number): DrinkKind {
  if (abv !== undefined && abv > 0.5) return 'alcohol';
  for (const [kind, re] of KIND_WORDS) if (re.test(name)) return kind;
  return 'other';
}

const VOLUME_PATTERNS: [RegExp, (n: number) => number][] = [
  [/(\d+(?:[.,]\d+)?)\s*(?:fl\.?\s*oz\.?|fluid\s+ounces?)/i, (n) => n],
  [/(\d+(?:[.,]\d+)?)\s*(?:ml|millilit(?:er|re)s?)\b/i, (n) => n / ML_PER_OZ],
  [/(\d+(?:[.,]\d+)?)\s*(?:cl|centilit(?:er|re)s?)\b/i, (n) => (n * 10) / ML_PER_OZ],
  [/(\d+(?:[.,]\d+)?)\s*(?:l|lit(?:er|re)s?)\b(?![.-]?\s*(?:carnitine|theanine))/i, (n) => (n * 1000) / ML_PER_OZ],
  [/(\d+(?:[.,]\d+)?)\s*(?:oz|ounces?)\b/i, (n) => n],
  [/(\d+(?:[.,]\d+)?)\s*cups?\b/i, (n) => n * 8],
];

// A table column or label line that names the unit first: "fl oz 12", "Volume (mL) 355".
const UNIT_FIRST = /^\s*(?:volume|size|amount)?\s*\(?\s*(fl\.?\s*oz|oz|ml)\s*\)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*$/im;
const VOLUME_FIRST = /^\s*volume\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*$/im;

/** The first volume printed in a line or block, in fl oz. "12 fl oz (355 mL)" reads as 12. */
export function parseVolumeOz(text: string): number | undefined {
  const first = text.match(UNIT_FIRST);
  if (first) {
    const n = Number(first[2].replace(',', '.'));
    if (Number.isFinite(n) && n > 0) return Math.round((/ml/i.test(first[1]) ? n / ML_PER_OZ : n) * 100) / 100;
  }
  const bare = text.match(VOLUME_FIRST);
  if (bare) return Math.round(Number(bare[1].replace(',', '.')) * 100) / 100;
  let best: { at: number; oz: number } | undefined;
  for (const [re, toOz] of VOLUME_PATTERNS) {
    const m = text.match(re);
    if (!m || m.index === undefined) continue;
    const n = Number(m[1].replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) continue;
    if (!best || m.index < best.at) best = { at: m.index, oz: toOz(n) };
  }
  return best ? Math.round(best.oz * 100) / 100 : undefined;
}

const ABV_PATTERNS = [
  /(\d+(?:[.,]\d+)?)\s*%\s*(?:abv|alc(?:ohol)?\.?(?:\s*\/?\s*vol\.?)?|vol\.?)/i,
  /\b(?:abv|alc(?:ohol)?\.?(?:\s*by\s*vol(?:ume)?)?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%/i,
  /\babv\s*[:=]?\s*(\d+(?:[.,]\d+)?)\b/i,
];

export function parseABV(text: string): number | undefined {
  for (const re of ABV_PATTERNS) {
    const m = text.match(re);
    if (!m) continue;
    const n = Number(m[1].replace(',', '.'));
    if (Number.isFinite(n) && n >= 0 && n <= 96) return n;
  }
  return undefined;
}

/** Volume, ABV and a kind guess from a drink's name and its own lines. */
export function parseDrinkExtras(name: string, text: string): DrinkExtras {
  const all = `${name}\n${text}`;
  const abv = parseABV(all);
  return { volumeOz: parseVolumeOz(text) ?? parseVolumeOz(name), abv, kind: guessKind(name, abv) };
}

const VOLUME_TOKEN = /\b\d+(?:[.,]\d+)?\s*(?:fl\.?\s*oz\.?|fluid\s+ounces?|ml|millilit(?:er|re)s?|cl|l|lit(?:er|re)s?|oz|ounces?|cups?)\b\.?/gi;
const ABV_TOKEN = /\b\d+(?:[.,]\d+)?\s*%\s*(?:abv|alc(?:ohol)?\.?(?:\s*\/?\s*vol\.?)?|vol\.?)|\b(?:abv|alc(?:ohol)?\.?\s*by\s*vol(?:ume)?)\s*[:=]?\s*\d+(?:[.,]\d+)?\s*%?/gi;
const SERVING_LINE = /^\s*(?:serv\w*|portion|per)\b/i;

/**
 * Drops the volume and ABV pieces from a drink's lines before the nutrient parser reads them, so
 * "12 fl oz, 140 kcal" reads only the calories and nothing shows as "not matched". Serving lines
 * keep their volume: the parser reads the serving size from them.
 */
export function stripDrinkTokens(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      if (SERVING_LINE.test(line)) return line;
      if (new RegExp(UNIT_FIRST.source, 'i').test(line) || new RegExp(VOLUME_FIRST.source, 'i').test(line)) return '';
      if (/^\s*abv\b/i.test(line)) return '';
      return line
        .replace(ABV_TOKEN, ' ')
        .replace(VOLUME_TOKEN, ' ')
        .replace(/\(\s*\)/g, ' ')
        .replace(/\s*([,;|])\s*(?=[,;|]|$)/g, '')
        .replace(/^[\s,;|·-]+/, '')
        .replace(/\s+/g, ' ')
        .trim();
    })
    .filter((l) => l !== '')
    .join('\n');
}

/** The parser's index without "water" as a label, so "Sparkling water" reads as a drink name. */
export function drinkIndex(index: AliasIndex): AliasIndex {
  return { ...index, words: index.words.filter((w) => w.key !== 'water') };
}

/** Grams of alcohol from volume and ABV: mL × ABV × 0.789 g/mL. An estimate, shown as one. */
export function alcoholGrams(volumeOz: number, abv: number): number {
  return Math.round(volumeOz * ML_PER_OZ * (abv / 100) * ETHANOL_DENSITY * 10) / 10;
}

/** How much of a drink entry counts toward the water and water-based target. */
export const waterPortion = (d: DrinkInfo) => d.waterOz ?? (d.waterBased ? d.volumeOz : 0);

/** Adds the alcohol estimate when ABV and volume are known and the label printed no alcohol grams. */
export function withAlcoholEstimate(n: Nutrients, d: DrinkInfo): { nutrients: Nutrients; estimated: boolean } {
  if (!d.abv || d.abv <= 0 || d.volumeOz <= 0 || n.micros.alcohol !== undefined) return { nutrients: n, estimated: false };
  return { nutrients: { ...n, micros: { ...n.micros, alcohol: alcoholGrams(d.volumeOz, d.abv) } }, estimated: true };
}

/** One entry for several drinks: summed volume, the water-based part kept, one kind if they share it. */
export function combineDrinks(list: DrinkInfo[]): DrinkInfo {
  const volumeOz = list.reduce((s, d) => s + d.volumeOz, 0);
  const waterOz = list.reduce((s, d) => s + waterPortion(d), 0);
  const kinds = [...new Set(list.map((d) => d.kind))];
  const kind = kinds.length === 1 ? kinds[0] : 'other';
  const allWater = waterOz >= volumeOz - 0.001;
  return { kind, volumeOz: round2(volumeOz), waterBased: allWater && volumeOz > 0, ...(allWater ? {} : { waterOz: round2(waterOz) }) };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Volume per serving as typed, in the chosen unit, to fl oz. */
export function toOz(value: string, unit: 'oz' | 'ml'): number | undefined {
  const n = Number(value.replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return round2(unit === 'ml' ? n / ML_PER_OZ : n);
}

export function fromOz(oz: number | undefined, unit: 'oz' | 'ml'): string {
  if (oz === undefined) return '';
  const v = unit === 'ml' ? oz * ML_PER_OZ : oz;
  return String(Math.round(v * (unit === 'ml' ? 1 : 100)) / (unit === 'ml' ? 1 : 100));
}
