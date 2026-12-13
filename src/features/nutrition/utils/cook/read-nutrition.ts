import type { Nutrients } from '@/features/nutrition/types/nutrition';
import type { AliasIndex } from '@/features/nutrition/utils/parse/aliases';
import { assemble, initialReview } from '@/features/nutrition/utils/parse/parse-result';
import { parseText } from '@/features/nutrition/utils/parse/parse-text';
import { fieldLine } from '@/features/import-kit/utils/read-import';
import { canonUnit } from '@/features/nutrition/utils/parse/units';
import { ENERGY_UNIT_SRC, nutrientHeaderLine } from '@/lib/text-equivalents';

/** Nutrition text ("Calories: 320, Protein: 28 g") read by the same reader as a paste; undefined when nothing matched. */
export function readNutritionText(text: string, index: AliasIndex): Nutrients | undefined {
  if (text.trim() === '') return undefined;
  const lines = text.split(/\n|,|;|·|\|/).map((l) => normalizeShort(l.trim())).filter((l) => l !== '');
  const result = parseText(lines.join('\n'), index);
  const a = assemble(result, initialReview(result), [], []);
  return a.count === 0 ? undefined : a.nutrients;
}

/** "450 cal" → "Calories 450", "30 g protein" → "Protein 30 g": amount-first fragments the label reader expects label-first. */
function normalizeShort(line: string): string {
  const cal = line.match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*(?:${ENERGY_UNIT_SRC})\\.?$`, 'i'));
  if (cal) return `Calories: ${cal[1]}`;
  const amt = line.match(/^(\d+(?:\.\d+)?)\s*(grams?|milligrams?|micrograms?|g|mg|mcg|µg)\.?\s+(.+)$/i);
  if (amt) return `${amt[3]}: ${amt[1]} ${canonUnit(amt[2]) ?? amt[2]}`;
  return line;
}

/** A JSON nutrition object (plain keys, unit-suffixed keys or schema.org "proteinContent") → nutrients. */
export function readNutritionObject(value: unknown, index: AliasIndex): Nutrients | undefined {
  if (typeof value === 'string') return readNutritionText(value, index);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const lines: string[] = [];
  for (const [rawKey, v] of Object.entries(value as Record<string, unknown>)) {
    if (rawKey.startsWith('@') || rawKey === 'servingSize') continue;
    const key = rawKey.replace(/Content$/, '');
    const cleaned = typeof v === 'string' ? v.replace(new RegExp(`\\s*(?:${ENERGY_UNIT_SRC})\\.?\\s*$`, 'i'), '').trim() : v;
    const header = typeof cleaned === 'string' || typeof cleaned === 'number' ? nutrientHeaderLine(key, String(cleaned)) : undefined;
    const line = header ?? fieldLine(key, cleaned);
    if (line) lines.push(line);
  }
  return lines.length === 0 ? undefined : readNutritionText(lines.join('\n'), index);
}
