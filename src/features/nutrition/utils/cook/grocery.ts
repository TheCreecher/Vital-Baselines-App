import type { GroceryInput, GroceryItem, IngredientLine, UnitFamily } from '@/features/nutrition/types/cookbook';
import { bestUnit, countUnit, familyOf, round2, singular, toBase, unitFor, unitKey, kitchenNumber } from '@/features/nutrition/utils/cook/units';

type Line = Pick<GroceryItem, 'name' | 'quantity' | 'unit'>;

/** "Garlic cloves, minced" and "garlic clove" match: lower case, singular words, preparation notes after a comma dropped. */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .split(',')[0]
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w !== '')
    .map(singular)
    .join(' ');
}

/** The bucket a line can merge in: same name, same unit family, and for counts the same count word. */
export function mergeKey(line: Line): string {
  const family: UnitFamily = familyOf(line.unit);
  const countWord = family === 'count' ? `:${line.unit ? (countUnit(line.unit) ?? singular(line.unit)) : ''}` : '';
  return `${nameKey(line.name)}|${family}${countWord}`;
}

/**
 * Adds up lines that are the same thing in compatible units: 500 g + 1 kg → 1.5 kg, 2 eggs + 3 eggs → 5 eggs,
 * 1 tbsp + 1 tsp → 4 tsp shown as 1.33 tbsp. Different families stay apart (1 cup oats and 100 g oats).
 * The first line of each group keeps its id, name and place in the list.
 */
export function consolidate<T extends Line & { sourceLabel?: string }>(lines: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const l of lines) {
    const k = mergeKey(l);
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  const out: T[] = [];
  for (const group of groups.values()) {
    const [first] = group;
    if (group.length === 1) {
      out.push(first);
      continue;
    }
    const sources = [...new Set(group.map((g) => g.sourceLabel).filter((s): s is string => s !== undefined && s !== ''))];
    const withAmount = group.filter((g) => g.quantity !== undefined);
    const merged = { ...first, sourceLabel: sources.length > 0 ? sources.join(', ') : first.sourceLabel };
    if (withAmount.length === 0) {
      out.push(merged);
      continue;
    }
    const family = familyOf(first.unit);
    const units = new Set(withAmount.map((g) => unitKey(g.unit) ?? countUnit(g.unit) ?? g.unit ?? ''));
    if (units.size === 1) {
      // One unit throughout: keep it as written (2 cup + 1 cup → 3 cup, not 0.19 gallon).
      const sum = withAmount.reduce((a, g) => a + (g.quantity ?? 0), 0);
      out.push({ ...merged, quantity: round2(sum), unit: withAmount[0].unit });
      continue;
    }
    const base = withAmount.reduce((a, g) => a + toBase(g.quantity ?? 0, g.unit), 0);
    const best = bestUnit(base, family);
    out.push({ ...merged, quantity: best.quantity, unit: family === 'count' ? first.unit : best.unit });
  }
  return out;
}

const AISLES: [string, RegExp][] = [
  ['Spices', /\b(salt|ground ginger|cumin|paprika|cinnamon|oregano|chili powder|garlic powder|onion powder|thyme|basil|rosemary|nutmeg|seasoning|spice|bay lea|cayenne|turmeric|vanilla)\b/],
  ['Meat & seafood', /\b(chicken|beef|pork|turkey|bacon|sausage|ham|steak|ground|lamb|fish|salmon|tuna|shrimp|cod|tilapia|brisket|ribs?)\b/],
  ['Dairy & eggs', /\b(milk|cheese|butter|yogurt|yoghurt|cream|egg|eggs|sour cream|cottage|mozzarella|cheddar|parmesan)\b/],
  ['Produce', /\b(apple|banana|berr|lettuce|spinach|kale|onion|garlic|tomato|potato|carrot|celery|pepper|cucumber|zucchini|broccoli|cauliflower|avocado|lemon|lime|orange|mushroom|cilantro|parsley|ginger|herb|scallion|cabbage|squash|fruit|vegetable|greens|jalape)/],
  ['Bakery', /\b(bread|bun|roll|tortilla|bagel|pita|wrap|croissant|muffin)\b/],
  ['Frozen', /\b(frozen|ice cream)\b/],
  ['Drinks', /\b(water|soda|juice|coffee|tea|broth|stock|seltzer)\b/],
  ['Pantry', /\b(rice|pasta|oat|flour|sugar|oil|vinegar|beans?|lentil|can|canned|sauce|honey|syrup|nut|almond|peanut|cereal|quinoa|baking|cocoa|chocolate|mayonnaise|mustard|ketchup|salsa|sriracha)\b/],
];

/** A best guess at the store section from the name. Spices first, so "garlic powder" is not Produce. */
export function aisleOf(name: string): string {
  const n = name.toLowerCase();
  if (/\bpepper(corn)?s?\b/.test(n) && (/\b(black|white|ground|cracked)\b/.test(n) || /^\s*pepper\s*$/.test(n))) return 'Spices';
  if (/\b(broth|stock|bouillon)\b/.test(n)) return 'Pantry';
  for (const [aisle, re] of AISLES) if (re.test(n)) return aisle;
  return 'Other';
}

export const AISLE_ORDER = ['Produce', 'Meat & seafood', 'Dairy & eggs', 'Bakery', 'Pantry', 'Spices', 'Frozen', 'Drinks', 'Other'];

/** Recipe or plan ingredients at a scale → grocery lines, already added up. */
export function groceryFromIngredients(lines: Pick<IngredientLine, 'name' | 'amount' | 'unit'>[], factor: number, sourceLabel: string): GroceryInput[] {
  const items: GroceryInput[] = lines
    .filter((l) => l.name.trim() !== '')
    .map((l) => ({
      name: l.name.split(',')[0].trim(),
      quantity: l.amount === undefined ? undefined : round2(l.amount * factor),
      unit: l.unit,
      aisle: aisleOf(l.name),
      sourceLabel,
    }));
  return consolidate(items);
}

/** "1.5 kg chicken thighs", "2 cans black beans", "1 cup oats", "5 eggs", "salt". */
export function groceryLine(item: Pick<GroceryItem, 'name' | 'quantity' | 'unit'>): string {
  if (item.quantity === undefined) return item.name;
  return [kitchenNumber(item.quantity), unitFor(item.unit, item.quantity), item.name].filter((x) => x !== undefined && x !== '').join(' ');
}

/** The list as plain text or Markdown checkboxes, by aisle. */
export function groceryText(items: GroceryItem[], style: 'text' | 'markdown', title = 'Grocery list'): string {
  const byAisle = new Map<string, GroceryItem[]>();
  for (const i of items) {
    const a = i.aisle ?? 'Other';
    byAisle.set(a, [...(byAisle.get(a) ?? []), i]);
  }
  const aisles = [...byAisle.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const blocks = aisles.map((a) => {
    const rows = (byAisle.get(a) ?? []).map((i) => (style === 'markdown' ? `- [${i.checked ? 'x' : ' '}] ${groceryLine(i)}` : `${i.checked ? '[x]' : '[ ]'} ${groceryLine(i)}`));
    return style === 'markdown' ? `## ${a}\n${rows.join('\n')}` : `${a}\n${rows.join('\n')}`;
  });
  const head = style === 'markdown' ? `# ${title}` : title;
  return [head, ...blocks].join('\n\n');
}

function rank(aisle: string): number {
  const i = AISLE_ORDER.indexOf(aisle);
  return i < 0 ? AISLE_ORDER.length : i;
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The list as CSV, one row per item, in aisle order. */
export function groceryCSV(items: GroceryItem[]): string {
  const rows: (string | number)[][] = [['aisle', 'item', 'quantity', 'unit', 'checked', 'source']];
  const sorted = [...items].sort((a, b) => rank(a.aisle ?? 'Other') - rank(b.aisle ?? 'Other') || (a.aisle ?? 'Other').localeCompare(b.aisle ?? 'Other'));
  for (const i of sorted) {
    rows.push([i.aisle ?? 'Other', i.name, i.quantity ?? '', i.unit ?? '', i.checked ? 'yes' : 'no', i.sourceLabel ?? '']);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}
