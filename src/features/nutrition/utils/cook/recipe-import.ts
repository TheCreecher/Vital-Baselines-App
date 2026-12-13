import type { ImportFormat } from '@/features/import-kit/types/import';
import { looksLikeJSON } from '@/features/import-kit/utils/read-import';
import type { IngredientLine, RecipeDraft } from '@/features/nutrition/types/cookbook';
import { stepTimer, splitSteps } from '@/features/nutrition/utils/cook/cook-steps';
import { column, readCSV } from '@/features/nutrition/utils/cook/csv';
import { parseIngredientLine } from '@/features/nutrition/utils/cook/ingredient-line';
import { readNutritionObject, readNutritionText } from '@/features/nutrition/utils/cook/read-nutrition';
import type { AliasIndex } from '@/features/nutrition/utils/parse/aliases';
import { nutrientHeader, nutrientHeaderLine } from '@/lib/text-equivalents';

type Section = 'none' | 'ingredients' | 'steps' | 'nutrition' | 'notes';

const SECTION_RE = /^(?:#{1,6}\s*)?(?:\*\*)?\s*(ingredients?|instructions?|steps|directions|method|preparation|nutrition(?:\s+facts)?(?:\s*\(?per serving\)?)?|notes?)\s*(?:\*\*)?\s*:?\s*(?:\*\*)?\s*(.*)$/i;
const FIELD_RE = /^(?:\*\*)?\s*(servings|serves|yield|yields|makes|prep(?:\s*time)?|cook(?:\s*time)?|total\s*time|category|tags?)\b\s*(?:\*\*)?\s*:?\s*(?:\*\*)?\s*(.+)$/i;
const TITLE_RE = /^(?:recipe|title|name)\s*:\s*(.+)$/i;
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*$/;

const sectionOf = (word: string): Section => {
  const w = word.toLowerCase();
  if (w.startsWith('ingredient')) return 'ingredients';
  if (w.startsWith('nutrition')) return 'nutrition';
  if (w.startsWith('note')) return 'notes';
  return 'steps';
};

/** "10 min", "1 hr 15 min", "PT1H15M", 25 → minutes. */
export function minutesOf(value: unknown): number | undefined {
  if (typeof value === 'number') return value > 0 ? Math.round(value) : undefined;
  if (typeof value !== 'string') return undefined;
  const iso = value.trim().match(/^P(?:T)?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (iso && (iso[1] || iso[2])) return Number(iso[1] ?? 0) * 60 + Number(iso[2] ?? 0);
  const secs = stepTimer(value);
  if (secs !== undefined) return Math.round(secs / 60);
  const n = Number(value.trim());
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
}

/** "4", "Serves 4-6", "12 muffins", ["4 servings"] → the first number. */
export function servingsOf(value: unknown): number | undefined {
  if (Array.isArray(value)) return servingsOf(value[0]);
  if (typeof value === 'number') return value > 0 ? value : undefined;
  if (typeof value !== 'string') return undefined;
  const m = value.match(/(\d+(?:\.\d+)?)/);
  const n = m ? Number(m[1]) : undefined;
  return n !== undefined && n > 0 ? n : undefined;
}

const tagList = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string').map((t) => t.trim()).filter((t) => t !== '');
  if (typeof v === 'string') return v.split(/[,;#]/).map((t) => t.trim()).filter((t) => t !== '');
  return [];
};

const blank = (title: string): RecipeDraft => ({ title, tags: [], servings: 1, ingredients: [], steps: [], skipped: [] });

/** Text or Markdown: one or more recipes, split on --- lines, top-level headings or "Recipe:" lines. */
export function parseRecipeText(body: string, index: AliasIndex): RecipeDraft[] {
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  const headingLevels = lines.map((l) => l.match(HEADING_RE)).filter((m): m is RegExpMatchArray => m !== null && !SECTION_RE.test(m[2])).map((m) => m[1].length);
  const titleLevel = headingLevels.length > 0 ? Math.min(...headingLevels) : 0;
  const out: RecipeDraft[] = [];
  let cur: RecipeDraft | undefined;
  let section: Section = 'none';
  let nutrition: string[] = [];
  let notes: string[] = [];
  let intro: string[] = [];
  const flush = () => {
    if (!cur) return;
    if (nutrition.length > 0) cur.perServing = readNutritionText(nutrition.join('\n'), index);
    const allNotes = [...intro, ...notes].join('\n').trim();
    if (allNotes !== '') cur.notes = allNotes;
    if (cur.ingredients.length > 0 || cur.steps.length > 0) out.push(cur);
    cur = undefined;
    section = 'none';
    nutrition = [];
    notes = [];
    intro = [];
  };
  const start = (title: string) => {
    flush();
    cur = blank(title.replace(/^\*\*|\*\*$/g, '').trim());
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (line === '') continue;
    if (/^(?:-{3,}|={3,}|\*{3,})$/.test(line)) {
      flush();
      continue;
    }
    const titled = line.match(TITLE_RE);
    if (titled) {
      start(titled[1]);
      continue;
    }
    const heading = line.match(HEADING_RE);
    const sec = line.match(SECTION_RE);
    if (heading && !sec && heading[1].length === titleLevel) {
      start(heading[2]);
      continue;
    }
    if (sec && (sec[2].trim() === '' || sectionOf(sec[1]) === 'notes' || sectionOf(sec[1]) === 'nutrition')) {
      if (!cur) cur = blank('Imported recipe');
      section = sectionOf(sec[1]);
      const inline = sec[2].trim();
      if (inline !== '' && section === 'notes') notes.push(inline);
      if (inline !== '' && section === 'nutrition') nutrition.push(inline);
      continue;
    }
    const field = line.match(FIELD_RE);
    if (field && section !== 'steps' && section !== 'notes' && section !== 'nutrition' && (line.includes(':') || /\d/.test(field[2]))) {
      if (!cur) cur = blank('Imported recipe');
      const key = field[1].toLowerCase();
      const value = field[2].trim();
      if (/^(serv|yield|make)/.test(key)) cur.servings = servingsOf(value) ?? cur.servings;
      else if (key.startsWith('prep')) cur.prepMinutes = minutesOf(value);
      else if (key.startsWith('cook')) cur.cookMinutes = minutesOf(value);
      else if (key === 'category') cur.category = value;
      else if (key.startsWith('tag')) cur.tags = tagList(value);
      continue;
    }
    if (heading) {
      // A deeper heading inside a recipe ("### For the sauce") groups ingredients; it is not one itself.
      if (!cur) start(heading[2]);
      continue;
    }
    if (!cur) {
      start(line);
      continue;
    }
    if (section === 'ingredients') {
      const ing = parseIngredientLine(line);
      if (ing) cur.ingredients.push(ing);
      continue;
    }
    if (section === 'steps') {
      const [step] = splitSteps(line);
      if (step) cur.steps.push(step);
      continue;
    }
    if (section === 'nutrition') {
      nutrition.push(line.replace(/^[-*•]\s*/, ''));
      continue;
    }
    if (section === 'notes') {
      notes.push(line.replace(/^[-*•]\s*/, ''));
      continue;
    }
    // Before any section: bullets read as ingredients, numbered lines as steps, the rest as a description.
    if (/^[-*•]\s+/.test(line)) {
      const ing = parseIngredientLine(line);
      if (ing) cur.ingredients.push(ing);
    } else if (/^\d+[.)]\s+/.test(line)) cur.steps.push(splitSteps(line)[0]);
    else intro.push(line);
  }
  flush();
  return out;
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : typeof v === 'number' ? String(v) : undefined);
const pick = (o: Record<string, unknown>, keys: string[]): unknown => keys.map((k) => o[k]).find((v) => v !== undefined && v !== null && v !== '');

function ingredientOf(v: unknown, index: AliasIndex): IngredientLine | undefined {
  if (typeof v === 'string') return parseIngredientLine(v);
  if (v === null || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const name = str(pick(o, ['name', 'item', 'ingredient', 'food', 'text']));
  if (!name) return undefined;
  const amountRaw = pick(o, ['amount', 'quantity', 'qty']);
  const amount = typeof amountRaw === 'number' ? amountRaw : typeof amountRaw === 'string' ? parseIngredientLine(`${amountRaw} x`)?.amount : undefined;
  const unit = str(pick(o, ['unit', 'units', 'measure']));
  const line: IngredientLine = amount === undefined && !unit ? (parseIngredientLine(name) ?? { name }) : { name, amount, unit };
  const n = readNutritionObject(pick(o, ['nutrition', 'nutrients']), index);
  return n ? { ...line, nutrients: n } : line;
}

function stepsOf(v: unknown): string[] {
  if (typeof v === 'string') return splitSteps(v);
  if (!Array.isArray(v)) return [];
  return v.flatMap((s): string[] => {
    if (typeof s === 'string') return splitSteps(s);
    if (s === null || typeof s !== 'object') return [];
    const o = s as Record<string, unknown>;
    if (Array.isArray(o.itemListElement)) return stepsOf(o.itemListElement);
    const t = str(pick(o, ['text', 'step', 'name', 'instruction']));
    return t ? [t] : [];
  });
}

export function recipeOfJSON(o: Record<string, unknown>, index: AliasIndex, fallback: string): RecipeDraft | undefined {
  const d = blank(str(pick(o, ['title', 'name', 'recipe', 'recipeName'])) ?? fallback);
  const ingredients = pick(o, ['ingredients', 'recipeIngredient', 'ingredientList']);
  d.ingredients = (Array.isArray(ingredients) ? ingredients : typeof ingredients === 'string' ? ingredients.split('\n') : []).map((i) => ingredientOf(i, index)).filter((i): i is IngredientLine => i !== undefined);
  d.steps = stepsOf(pick(o, ['steps', 'instructions', 'recipeInstructions', 'directions', 'method']));
  d.servings = servingsOf(pick(o, ['servings', 'baseServings', 'yield', 'recipeYield', 'serves'])) ?? 1;
  d.prepMinutes = minutesOf(pick(o, ['prepMinutes', 'prep', 'prepTime', 'prep_time', 'prep_minutes']));
  d.cookMinutes = minutesOf(pick(o, ['cookMinutes', 'cook', 'cookTime', 'cook_time', 'cook_minutes']));
  const cat = pick(o, ['category', 'recipeCategory']);
  d.category = Array.isArray(cat) ? str(cat[0]) : str(cat);
  d.tags = tagList(pick(o, ['tags', 'keywords']));
  d.perServing = readNutritionObject(pick(o, ['perServingNutrition', 'nutritionPerServing', 'perServing', 'nutrition', 'nutrients']), index);
  d.notes = str(pick(o, ['notes', 'note', 'description']));
  return d.ingredients.length > 0 || d.steps.length > 0 ? d : undefined;
}

export function parseRecipeJSON(body: string, index: AliasIndex): RecipeDraft[] {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return [];
  }
  const objects = (v: unknown): Record<string, unknown>[] => {
    if (Array.isArray(v)) return v.flatMap(objects);
    if (v === null || typeof v !== 'object') return [];
    const o = v as Record<string, unknown>;
    if (Array.isArray(o.recipes)) return objects(o.recipes);
    if (Array.isArray(o['@graph'])) return objects((o['@graph'] as unknown[]).filter((g) => g !== null && typeof g === 'object' && String((g as Record<string, unknown>)['@type']).includes('Recipe')));
    return [o];
  };
  return objects(data)
    .map((o, i) => recipeOfJSON(o, index, `Recipe ${i + 1}`))
    .filter((r): r is RecipeDraft => r !== undefined);
}

const NUTRIENT_COLUMNS = ['calories', 'kcal', 'protein', 'carbs', 'carbohydrate', 'carbohydrates', 'fat', 'total fat', 'fiber', 'sugar', 'sodium', 'cholesterol', 'saturated fat'];

/** CSV: one row per ingredient or step, grouped by the recipe column. Blank recipe cells continue the recipe above. */
export function parseRecipeCSV(body: string, index: AliasIndex): RecipeDraft[] {
  const { headers, rows } = readCSV(body);
  const recipeCol = column(headers, ['recipe', 'title', 'recipe name', 'name']);
  const ingCol = column(headers, ['ingredient', 'ingredients', 'item']);
  const qtyCol = column(headers, ['quantity', 'amount', 'qty']);
  const unitCol = column(headers, ['unit', 'units']);
  const stepCol = column(headers, ['step', 'steps', 'instruction', 'instructions', 'direction', 'directions']);
  const nutCols = headers.filter((h) => NUTRIENT_COLUMNS.includes(h) || nutrientHeader(h) !== undefined || /_(?:g|mg|mcg)$/.test(h));
  const byTitle = new Map<string, RecipeDraft>();
  const nutrition = new Map<string, string[]>();
  let last = 'Imported recipe';
  for (const row of rows) {
    const title = (recipeCol ? row[recipeCol] : '') || last;
    last = title;
    const d = byTitle.get(title) ?? blank(title);
    byTitle.set(title, d);
    const ingName = ingCol ? row[ingCol] : '';
    if (ingName) {
      const qty = qtyCol ? row[qtyCol] : '';
      const unit = unitCol ? row[unitCol] : '';
      const parsed = qty !== '' || unit !== '' ? parseIngredientLine(`${qty} ${unit} ${ingName}`.trim()) : parseIngredientLine(ingName);
      if (parsed) d.ingredients.push(unit !== '' && !parsed.unit ? { ...parsed, unit } : parsed);
    }
    const step = stepCol ? row[stepCol] : '';
    if (step) d.steps.push(...splitSteps(step));
    const s = servingsOf(row.servings || row.yield || row.serves);
    if (s) d.servings = s;
    const prep = minutesOf(row.prep || row['prep time'] || row.prep_minutes || '');
    if (prep) d.prepMinutes = prep;
    const cook = minutesOf(row.cook || row['cook time'] || row.cook_minutes || '');
    if (cook) d.cookMinutes = cook;
    if (row.category) d.category = row.category;
    if (row.tags) d.tags = tagList(row.tags);
    if (row.notes) d.notes = row.notes;
    const nut = nutCols.filter((c) => row[c] !== '' && row[c] !== undefined).map((c) => nutrientHeaderLine(c, row[c]) ?? `${c}: ${row[c]}`);
    if (nut.length > 0 && !nutrition.has(title)) nutrition.set(title, nut);
  }
  for (const [title, lines] of nutrition) {
    const d = byTitle.get(title);
    if (d) d.perServing = readNutritionText(lines.join('\n'), index);
  }
  return [...byTitle.values()].filter((d) => d.ingredients.length > 0 || d.steps.length > 0);
}

/** Any of the four formats → recipes for review. Nothing is saved here. */
export function parseRecipes(body: string, format: ImportFormat, index: AliasIndex): RecipeDraft[] {
  if (format === 'json' || looksLikeJSON(body)) return parseRecipeJSON(body, index);
  if (format === 'csv') return parseRecipeCSV(body, index);
  return parseRecipeText(body, index);
}
