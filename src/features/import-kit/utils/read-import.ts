import type { ImportFormat, ImportResult, ImportRow } from '@/features/import-kit/types/import';
import { readCSV } from '@/features/nutrition/utils/cook/csv';

export const MAX_IMPORT_CHARS = 60000;
export const IMPORT_EXTENSIONS = ['.txt', '.md', '.csv', '.json'] as const;

const NAME_KEYS = ['name', 'title', 'food', 'item', 'drink', 'description', 'label', 'product'];
const LIST_KEYS = ['items', 'foods', 'drinks', 'meals', 'entries', 'rows', 'data', 'ingredients', 'results'];
const NESTED_KEYS = ['nutrients', 'nutrition', 'macros', 'micros', 'values', 'facts'];
const SKIP_KEYS = new Set([
  'id', 'uuid', 'date', 'time', 'timestamp', 'eatenat', 'createdat', 'updatedat', 'notes', 'note', 'source', 'url', 'image', 'brand', 'category', 'tags',
  'servinglabel', 'volumefloz', 'isdrink', 'chain', 'section', 'sourceconfidence', 'caffeineestimated',
]);

/** JSON keys → the label the text reader already knows, with the unit it reads by default. */
const LABELS: Record<string, [string, string]> = {
  calories: ['Calories', ''],
  kcal: ['Calories', ''],
  energy: ['Calories', ''],
  energy_kcal: ['Calories', ''],
  protein: ['Protein', 'g'],
  carbs: ['Total carbohydrate', 'g'],
  carbohydrate: ['Total carbohydrate', 'g'],
  carbohydrates: ['Total carbohydrate', 'g'],
  total_carbs: ['Total carbohydrate', 'g'],
  total_carbohydrate: ['Total carbohydrate', 'g'],
  net_carbs: ['Net carbs', 'g'],
  fat: ['Total fat', 'g'],
  total_fat: ['Total fat', 'g'],
  saturated_fat: ['Saturated fat', 'g'],
  sat_fat: ['Saturated fat', 'g'],
  trans_fat: ['Trans fat', 'g'],
  fiber: ['Dietary fiber', 'g'],
  fibre: ['Dietary fiber', 'g'],
  dietary_fiber: ['Dietary fiber', 'g'],
  sugar: ['Total sugars', 'g'],
  sugars: ['Total sugars', 'g'],
  total_sugar: ['Total sugars', 'g'],
  total_sugars: ['Total sugars', 'g'],
  added_sugar: ['Added sugars', 'g'],
  added_sugars: ['Added sugars', 'g'],
  sugar_alcohol: ['Sugar alcohol', 'g'],
  sugar_alcohols: ['Sugar alcohol', 'g'],
  cholesterol: ['Cholesterol', 'mg'],
  sodium: ['Sodium', 'mg'],
  potassium: ['Potassium', 'mg'],
  calcium: ['Calcium', 'mg'],
  iron: ['Iron', 'mg'],
  magnesium: ['Magnesium', 'mg'],
  caffeine: ['Caffeine', 'mg'],
  serving: ['Serving size', ''],
  serving_size: ['Serving size', ''],
  servings: ['Servings', ''],
  volume: ['Volume', 'fl oz'],
  fl_oz: ['Volume', 'fl oz'],
  oz: ['Volume', 'fl oz'],
  volume_oz: ['Volume', 'fl oz'],
  volume_fl_oz: ['Volume', 'fl oz'],
  ml: ['Volume', 'mL'],
  volume_ml: ['Volume', 'mL'],
  abv: ['ABV', '%'],
};

const UNIT_SUFFIX: [RegExp, string][] = [
  [/_(mg)$/, 'mg'],
  [/_(mcg|ug|µg)$/, 'mcg'],
  [/_(g|grams?)$/, 'g'],
  [/_(kcal)$/, ''],
  [/_(ml)$/, 'mL'],
  [/_(fl_?oz|oz)$/, 'fl oz'],
];

const keyOf = (k: string) =>
  k
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();

const words = (k: string) => k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** One "Label: value unit" line for a JSON field, or null when the field is not a nutrient. */
export function fieldLine(rawKey: string, value: unknown): string | null {
  const k = keyOf(rawKey);
  if (SKIP_KEYS.has(k.replace(/_/g, '')) || NAME_KEYS.includes(k)) return null;
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const v = value as Record<string, unknown>;
    if (typeof v.value === 'number' || typeof v.amount === 'number' || typeof v.quantity === 'number') {
      const n = (v.value ?? v.amount ?? v.quantity) as number;
      const unit = typeof v.unit === 'string' ? v.unit : '';
      return fieldLine(rawKey, `${n} ${unit}`.trim());
    }
    return null;
  }
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const text = String(value).trim();
  if (text === '') return null;
  const known = LABELS[k];
  if (known) {
    const hasUnit = typeof value === 'string' && /[a-zµ%]/i.test(text);
    return `${known[0]}: ${text}${hasUnit || known[1] === '' ? '' : known[1] === '%' ? '%' : ` ${known[1]}`}`;
  }
  for (const [re, unit] of UNIT_SUFFIX) {
    if (!re.test(k)) continue;
    const base = k.replace(re, '');
    const label = LABELS[base]?.[0] ?? words(base);
    return `${label}: ${text}${typeof value === 'number' && unit !== '' ? ` ${unit}` : ''}`;
  }
  if (typeof value !== 'number' && !/^[\d.,]+\s*[a-zµ%]*$/i.test(text)) return null;
  return `${words(k)}: ${text}`;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** One object → a name and its nutrient lines. Nested nutrient groups are read in place. */
export function rowOf(obj: Record<string, unknown>, fallbackName: string): ImportRow {
  const entries = Object.entries(obj);
  const nameEntry = entries.find(([k, v]) => NAME_KEYS.includes(keyOf(k)) && typeof v === 'string' && v.trim() !== '');
  const lines: string[] = [];
  for (const [k, v] of entries) {
    if (NESTED_KEYS.includes(keyOf(k)) && isRecord(v)) {
      for (const [nk, nv] of Object.entries(v)) {
        const line = fieldLine(nk, nv);
        if (line) lines.push(line);
      }
      continue;
    }
    if (NESTED_KEYS.includes(keyOf(k)) && Array.isArray(v)) {
      for (const n of v) {
        if (!isRecord(n)) continue;
        const label = n.name ?? n.nutrient ?? n.label;
        if (typeof label !== 'string') continue;
        const line = fieldLine(label, typeof n.value === 'number' || typeof n.amount === 'number' ? { value: n.value ?? n.amount, unit: n.unit } : undefined);
        if (line) lines.push(line);
      }
      continue;
    }
    const line = fieldLine(k, v);
    if (line) lines.push(line);
  }
  return { name: nameEntry ? String(nameEntry[1]).trim() : fallbackName, lines };
}

/** The list of rows a JSON value holds: an array, an object with a list under a common key, or one object. */
export function rowsOfJSON(value: unknown): ImportRow[] {
  const list = Array.isArray(value)
    ? value
    : isRecord(value)
      ? ((Object.entries(value).find(([k, v]) => LIST_KEYS.includes(keyOf(k)) && Array.isArray(v))?.[1] as unknown[] | undefined) ?? [value])
      : [];
  return list
    .filter(isRecord)
    .map((o, i) => rowOf(o, `Item ${i + 1}`))
    .filter((r) => r.lines.length > 0);
}

/** Rows → blocks separated by blank lines: the multi-item shape the reader splits on. */
export const rowsToText = (rows: ImportRow[]) => rows.map((r) => [r.name, ...r.lines].join('\n')).join('\n\n');

/** CSV rows → the same name-and-lines shape JSON rows take; metadata columns are skipped. */
export function rowsOfCSV(body: string): ImportRow[] {
  const { headers, rows } = readCSV(body);
  if (headers.length === 0) return [];
  const nameKey = headers.find((h) => NAME_KEYS.includes(keyOf(h)));
  if (!nameKey) return [];
  return rows
    .map((row, i) => {
      const name = (row[nameKey] ?? '').trim() || `Item ${i + 1}`;
      const lines: string[] = [];
      for (const h of headers) {
        if (h === nameKey) continue;
        const line = fieldLine(h, row[h]);
        if (line) lines.push(line);
      }
      return { name, lines };
    })
    .filter((r) => r.lines.length > 0);
}

export function formatOf(fileName: string, body: string): ImportFormat {
  const ext = fileName.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? '';
  if (ext === '.json') return 'json';
  if (ext === '.csv') return 'csv';
  if (ext === '.md' || ext === '.markdown') return 'markdown';
  if (looksLikeJSON(body)) return 'json';
  return 'text';
}

export function looksLikeJSON(text: string): boolean {
  const t = text.trim();
  return (t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'));
}

/** Reads a file's text or a pasted text into what the food and drink reader takes. Runs on the phone only. */
export function readImport(fileName: string, body: string): ImportResult {
  const name = fileName === '' ? 'The text' : fileName;
  if (body.trim() === '' || body.includes('\u0000')) {
    return { format: 'text', text: '', rows: 0, ok: false, note: `${name} has no readable text. Plain text, Markdown, CSV and JSON files work.` };
  }
  const format = formatOf(fileName, body);
  if (format === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      return { format, text: '', rows: 0, ok: false, note: `${name} is not valid JSON. Check the brackets and quotes, or paste it as plain text.` };
    }
    const rows = rowsOfJSON(parsed);
    if (rows.length === 0) {
      return { format, text: '', rows: 0, ok: false, note: `${name} has no food or drink rows with values. Each row needs a name and at least one number, like "calories": 120.` };
    }
    const text = rowsToText(rows).slice(0, MAX_IMPORT_CHARS);
    return { format, text, rows: rows.length, ok: true, note: `Read ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} from ${name}. Check them before saving.` };
  }
  if (format === 'csv') {
    const rows = rowsOfCSV(body);
    if (rows.length > 0) {
      const text = rowsToText(rows).slice(0, MAX_IMPORT_CHARS);
      return { format, text, rows: rows.length, ok: true, note: `Read ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} from ${name}. Check them before saving.` };
    }
  }
  const cut = body.length > MAX_IMPORT_CHARS;
  return {
    format,
    text: body.slice(0, MAX_IMPORT_CHARS),
    rows: 0,
    ok: true,
    note: cut ? `Read the first part of ${name}. Check it below.` : `Read ${name}. Check the text below.`,
  };
}
