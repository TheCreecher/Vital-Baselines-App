import type { ImportFormat } from '@/features/import-kit/types/import';
import { looksLikeJSON } from '@/features/import-kit/utils/read-import';
import type { PlanDraftDay, PlanDraftItem } from '@/features/nutrition/types/cookbook';
import type { MealSlot, Nutrients, PlanSourceKind, Recipe, SavedMeal } from '@/features/nutrition/types/nutrition';
import { column, readCSV } from '@/features/nutrition/utils/cook/csv';
import { readNutritionObject, readNutritionText } from '@/features/nutrition/utils/cook/read-nutrition';
import { nameKey } from '@/features/nutrition/utils/cook/grocery';
import type { AliasIndex } from '@/features/nutrition/utils/parse/aliases';
import { addDays, dayKey, startOfDay } from '@/lib/dates';
import { nutrientHeader, nutrientHeaderLine } from '@/lib/text-equivalents';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * A day label → a local day key, counted from start: "Monday" is the next Monday on or after start,
 * "Day 3" is start + 2, "2026-12-15", "12/15", "Dec 15" are those dates (a month-day with no year takes
 * the next one on or after start). Undefined when the label is not a day.
 */
export function dayOfLabel(raw: string, start: Date): string | undefined {
  const s0 = startOfDay(start);
  const t = raw.toLowerCase().replace(/[*#_]/g, '').replace(/[:–—-]+\s*$/, '').trim();
  if (t === '') return undefined;
  const iso = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) return dayKey(new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
  const md = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (md) {
    const y = md[3] ? (md[3].length === 2 ? 2000 + Number(md[3]) : Number(md[3])) : undefined;
    return monthDay(Number(md[1]) - 1, Number(md[2]), y, s0);
  }
  const named = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/);
  if (named) return monthDay(MONTHS.indexOf(named[1].slice(0, 3)), Number(named[2]), named[3] ? Number(named[3]) : undefined, s0);
  const dayN = t.match(/^day\s*(\d{1,2})\b/);
  if (dayN) return dayKey(addDays(s0, Math.max(0, Number(dayN[1]) - 1)));
  if (/^today\b/.test(t)) return dayKey(s0);
  if (/^tomorrow\b/.test(t)) return dayKey(addDays(s0, 1));
  const wd = WEEKDAYS.findIndex((w) => new RegExp(`^${w.slice(0, 3)}(?:${w.slice(3)})?\\.?\\b`).test(t));
  if (wd >= 0) return dayKey(addDays(s0, (wd - s0.getDay() + 7) % 7));
  return undefined;
}

function monthDay(month: number, day: number, year: number | undefined, start: Date): string | undefined {
  if (month < 0 || month > 11 || day < 1 || day > 31) return undefined;
  if (year !== undefined) return dayKey(new Date(year, month, day));
  const d = new Date(start.getFullYear(), month, day);
  return dayKey(d < start ? new Date(start.getFullYear() + 1, month, day) : d);
}

/** A whole line that is only a day ("Monday", "## Tue Dec 15", "Day 2:"). */
function isDayLine(line: string): boolean {
  const t = line.replace(/^#{1,6}\s*/, '').replace(/[*_]/g, '').replace(/[:–—-]+\s*$/, '').trim();
  if (t.length > 40 || t.includes(':')) return false;
  return /^(?:(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*\.?,?\s*)?(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)?$/i.test(t) && t !== ''
    || /^day\s*\d{1,2}$/i.test(t)
    || /^(today|tomorrow)$/i.test(t);
}

/** "x2", "2x", "×2", "(2 servings)" → 2, and the text without it. */
export function servingsIn(text: string): { servings: number; rest: string } {
  const patterns = [/\(\s*(\d+(?:\.\d+)?)\s*servings?\s*\)/i, /\b(\d+(?:\.\d+)?)\s*servings?\b/i, /(?:^|\s)[x×]\s*(\d+(?:\.\d+)?)\b/i, /\b(\d+(?:\.\d+)?)\s*[x×](?=\s|$)/i];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return { servings: Number(m[1]), rest: text.replace(m[0], ' ').replace(/\s+/g, ' ').trim() };
  }
  return { servings: 1, rest: text.trim() };
}

/** "Greek yogurt bowl (2 servings) — 450 cal, 30 g protein" → name, servings, nutrients. */
export function planItemOf(text: string, index: AliasIndex, slotName?: string): PlanDraftItem | undefined {
  const cleaned = text.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim();
  const [head, ...tail] = cleaned.split(/\s+[—–|]\s+|\s+-\s+(?=\d)|\s*\|\s*/);
  const { servings, rest } = servingsIn(head);
  const name = rest.replace(/[,;:\s]+$/, '').trim();
  if (name === '') return undefined;
  const nutrients = tail.length > 0 ? readNutritionText(tail.join(', '), index) : undefined;
  return { slotName, name, servings, nutrients };
}

/** "Breakfast: oats; berries" → slot name and the items after it. The slot part is short and has no numbers of nutrients. */
function slotSplit(line: string): { slot?: string; rest: string } {
  const m = line.replace(/^\s*[-*•]\s+/, '').match(/^(?:\*\*)?([A-Za-z][A-Za-z0-9 ]{0,18}?)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/);
  if (!m) return { rest: line };
  return { slot: m[1].trim(), rest: m[2].trim() };
}

/** Text or Markdown: day lines, then "Slot: item" lines or a slot line with bullets under it. */
export function parsePlanText(body: string, start: Date, index: AliasIndex): PlanDraftDay[] {
  const days: PlanDraftDay[] = [];
  let day: PlanDraftDay | undefined;
  let slot: string | undefined;
  const ensureDay = () => {
    if (!day) {
      day = { label: 'Today', dayKey: dayKey(start), items: [] };
      days.push(day);
    }
    return day;
  };
  for (const raw of body.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (line === '' || /^(?:-{3,}|={3,})$/.test(line)) continue;
    if (isDayLine(line)) {
      const label = line.replace(/^#{1,6}\s*/, '').replace(/[*_]/g, '').replace(/[:–—-]+\s*$/, '').trim();
      day = { label, dayKey: dayOfLabel(label, start), items: [] };
      days.push(day);
      slot = undefined;
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      slot = heading[1].replace(/[*:]/g, '').trim();
      continue;
    }
    const split = slotSplit(line);
    if (split.slot !== undefined && split.rest === '') {
      slot = split.slot;
      continue;
    }
    const target = ensureDay();
    if (split.slot !== undefined) {
      for (const part of split.rest.split(/\s*;\s*/)) {
        const item = planItemOf(part, index, split.slot);
        if (item) target.items.push(item);
      }
      continue;
    }
    // A bare line with no bullet and no colon after a day line names a slot ("Breakfast").
    if (!/^\s*[-*•\d]/.test(line) && !/[—–|]/.test(line) && line.split(/\s+/).length <= 2 && slot === undefined) {
      slot = line;
      continue;
    }
    for (const part of line.split(/\s*;\s*/)) {
      const item = planItemOf(part, index, slot);
      if (item) target.items.push(item);
    }
  }
  return days.filter((d) => d.items.length > 0);
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : typeof v === 'number' ? String(v) : undefined);
const pick = (o: Record<string, unknown>, keys: string[]): unknown => keys.map((k) => o[k]).find((v) => v !== undefined && v !== null && v !== '');

function itemsOfJSON(v: unknown, index: AliasIndex, slotName?: string): PlanDraftItem[] {
  if (typeof v === 'string') {
    const split = slotSplit(v);
    return split.rest.split(/\s*;\s*/).flatMap((part) => {
      const item = planItemOf(part, index, split.slot ?? slotName);
      return item ? [item] : [];
    });
  }
  if (Array.isArray(v)) return v.flatMap((x) => itemsOfJSON(x, index, slotName));
  if (v === null || typeof v !== 'object') return [];
  const o = v as Record<string, unknown>;
  const slot = str(pick(o, ['slot', 'meal', 'mealSlot', 'time'])) ?? slotName;
  const inner = pick(o, ['items', 'foods', 'recipes', 'dishes']);
  if (Array.isArray(inner)) return itemsOfJSON(inner, index, slot);
  const name = str(pick(o, ['name', 'item', 'recipe', 'food', 'title', 'dish']));
  if (!name) return [];
  const servingsRaw = pick(o, ['servings', 'serving', 'qty', 'quantity']);
  const servings = typeof servingsRaw === 'number' && servingsRaw > 0 ? servingsRaw : Number(servingsRaw) > 0 ? Number(servingsRaw) : 1;
  const nutrients = readNutritionObject(pick(o, ['nutrition', 'nutrients', 'perServing']), index) ?? readNutritionObject(Object.fromEntries(Object.entries(o).filter(([k]) => /^(calories|kcal|protein|carbs|carbohydrate|fat|fiber|sugar|sodium|cholesterol)/i.test(k) || nutrientHeader(k) !== undefined)), index);
  return [{ slotName: slot, name, servings, nutrients }];
}

export function parsePlanJSON(body: string, start: Date, index: AliasIndex): PlanDraftDay[] {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return [];
  }
  const root = data !== null && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : undefined;
  const list = Array.isArray(data) ? data : root ? (pick(root, ['days', 'plan', 'mealPlan', 'meals']) ?? undefined) : undefined;
  const dayOf = (label: string, items: PlanDraftItem[]): PlanDraftDay => ({ label, dayKey: dayOfLabel(label, start), items });
  if (Array.isArray(list)) {
    const days: PlanDraftDay[] = [];
    for (const [i, entry] of list.entries()) {
      if (entry === null || typeof entry !== 'object') continue;
      const o = entry as Record<string, unknown>;
      const label = str(pick(o, ['date', 'day', 'label', 'name'])) ?? `Day ${i + 1}`;
      const meals = pick(o, ['meals', 'items', 'slots', 'foods']);
      if (meals !== undefined) {
        days.push(dayOf(label, itemsOfJSON(meals, index)));
        continue;
      }
      // A flat row: {date, slot, name}. Rows for the same date join one day.
      const items = itemsOfJSON(o, index);
      const existing = days.find((d) => d.label === label);
      if (existing) existing.items.push(...items);
      else days.push(dayOf(label, items));
    }
    return days.filter((d) => d.items.length > 0);
  }
  // {"Monday": [...], "Tuesday": {...}}: keys that read as days.
  if (root) {
    return Object.entries(root)
      .filter(([k]) => dayOfLabel(k, start) !== undefined)
      .map(([k, v]) => dayOf(k, itemsOfJSON(v, index)))
      .filter((d) => d.items.length > 0);
  }
  return [];
}

export function parsePlanCSV(body: string, start: Date, index: AliasIndex): PlanDraftDay[] {
  const { headers, rows } = readCSV(body);
  const dayCol = column(headers, ['date', 'day']);
  const slotCol = column(headers, ['slot', 'meal', 'meal slot', 'time']);
  const nameCol = column(headers, ['item', 'name', 'food', 'recipe', 'dish']);
  const servCol = column(headers, ['servings', 'serving', 'qty', 'quantity']);
  if (!nameCol) return [];
  const nutCols = headers.filter((h) => /^(calories|kcal|protein|carbs|carbohydrate|fat|total fat|fiber|sugar|sodium|cholesterol)/.test(h) || nutrientHeader(h) !== undefined);
  const days: PlanDraftDay[] = [];
  let lastDay = 'Today';
  for (const row of rows) {
    const label = (dayCol ? row[dayCol] : '') || lastDay;
    lastDay = label;
    const name = row[nameCol];
    if (!name) continue;
    const nut = nutCols.filter((c) => row[c] !== '').map((c) => nutrientHeaderLine(c, row[c]) ?? `${c}: ${row[c]}`);
    const item: PlanDraftItem = {
      slotName: slotCol ? row[slotCol] || undefined : undefined,
      name,
      servings: servCol && Number(row[servCol]) > 0 ? Number(row[servCol]) : 1,
      nutrients: nut.length > 0 ? readNutritionText(nut.join('\n'), index) : undefined,
    };
    const d = days.find((x) => x.label === label);
    if (d) d.items.push(item);
    else days.push({ label, dayKey: dayOfLabel(label, start), items: [item] });
  }
  return days;
}

/** Any format → plan days for review. start is the first day "Monday" or "Day 1" counts from. */
export function parsePlan(body: string, format: ImportFormat, start: Date, index: AliasIndex): PlanDraftDay[] {
  if (format === 'json' || looksLikeJSON(body)) return parsePlanJSON(body, start, index);
  if (format === 'csv') return parsePlanCSV(body, start, index);
  return parsePlanText(body, start, index);
}

export interface ResolvedPlanItem {
  date: string;
  slotID: string;
  name: string;
  servings: number;
  sourceKind: PlanSourceKind;
  recipeID?: string;
  savedID?: string;
  /** One serving. Zero nutrients when the text named none and nothing matched. */
  nutrients: Nutrients;
  /** "Recipe", "Saved Library", "From the text" or "No nutrition". */
  matchedBy: string;
}

export interface ResolveSources {
  slots: MealSlot[];
  recipes: Recipe[];
  saved: SavedMeal[];
  recipeNutrients: (r: Recipe) => Nutrients;
  empty: Nutrients;
}

/** Matches a written slot ("Breakfast", "meal 2") to the profile's slots by name or label; the first slot otherwise. */
export function slotFor(name: string | undefined, slots: MealSlot[]): MealSlot | undefined {
  const sorted = [...slots].sort((a, b) => a.order - b.order || a.defaultMinutes - b.defaultMinutes);
  if (!name) return sorted[0];
  const n = name.toLowerCase().trim();
  const named = sorted.find((s) => s.name.toLowerCase() === n || s.label.toLowerCase() === n) ?? sorted.find((s) => s.name.toLowerCase().startsWith(n) || n.startsWith(s.name.toLowerCase()));
  if (named) return named;
  // Numbered slots ("Meal 1", "Meal 2") have no meal words, so a written meal maps by where it falls in the day.
  const at = MEAL_ORDER.find(([re]) => re.test(n))?.[1];
  if (at === undefined || sorted.length === 0) return sorted[0];
  const last = sorted.length - 1;
  const index = { first: 0, middle: Math.floor(sorted.length / 2), last }[at];
  return sorted[Math.min(index, last)];
}

/** Common meal words and where in the day they fall: first slot, middle slot or last slot. */
const MEAL_ORDER: [RegExp, 'first' | 'middle' | 'last'][] = [
  [/^(breakfast|brunch|morning)/, 'first'],
  [/^(lunch|midday|noon)/, 'middle'],
  [/^(dinner|supper|evening)/, 'last'],
  [/^snack/, 'last'],
];

/** Each item → a slot and a source: a Cookbook recipe by name, then a Saved Library entry, then the text's own numbers. */
export function resolvePlan(days: PlanDraftDay[], src: ResolveSources): ResolvedPlanItem[] {
  const out: ResolvedPlanItem[] = [];
  for (const d of days) {
    if (!d.dayKey) continue;
    for (const item of d.items) {
      const slot = slotFor(item.slotName, src.slots);
      if (!slot) continue;
      const key = nameKey(item.name);
      const recipe = src.recipes.find((r) => nameKey(r.name) === key);
      const saved = recipe ? undefined : src.saved.find((s) => !s.drink && nameKey(s.name) === key);
      const base = { date: d.dayKey, slotID: slot.id, name: item.name, servings: item.servings };
      if (recipe) out.push({ ...base, name: recipe.name, sourceKind: 'recipe', recipeID: recipe.id, nutrients: item.nutrients ?? src.recipeNutrients(recipe), matchedBy: 'Recipe' });
      else if (saved) out.push({ ...base, name: saved.name, sourceKind: 'preset', savedID: saved.id, nutrients: item.nutrients ?? stripNutrients(saved), matchedBy: 'Saved Library' });
      else out.push({ ...base, sourceKind: 'manual', nutrients: item.nutrients ?? src.empty, matchedBy: item.nutrients ? 'From the text' : 'No nutrition' });
    }
  }
  return out;
}

function stripNutrients(n: Nutrients): Nutrients {
  return { calories: n.calories, protein: n.protein, carbs: n.carbs, fat: n.fat, fiberSoluble: n.fiberSoluble, fiberInsoluble: n.fiberInsoluble, fiberTotal: n.fiberTotal, micros: { ...(n.micros ?? {}) } };
}
