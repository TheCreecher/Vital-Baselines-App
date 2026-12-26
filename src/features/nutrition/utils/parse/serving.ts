import type { ServingParse } from '@/features/nutrition/types/parse';
import { ML_PER_FL_OZ } from '@/features/nutrition/utils/parse/units';

const num = (s: string) => {
  const t = s.trim();
  const frac = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) + Number(frac[2]) / Number(frac[3]);
  const simple = t.match(/^(\d+)\/(\d+)$/);
  if (simple) return Number(simple[1]) / Number(simple[2]);
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

/** "(55g)", "(250 mL)", "(21 fl oz)" or "30 g" inside a serving description. */
export function servingAmounts(text: string): Pick<ServingParse, 'grams' | 'ml'> {
  const g = text.match(/(\d+(?:\.\d+)?)\s*(?:g|grams?|gr)\b/i);
  const ml = text.match(/(\d+(?:\.\d+)?)\s*ml\b/i);
  const oz = text.match(/(\d+(?:\.\d+)?)\s*(?:fl\.?\s*oz\.?|fluid\s+ounces?)(?![a-z])/i);
  const mlValue = ml ? Number(ml[1]) : oz ? Math.round(Number(oz[1]) * ML_PER_FL_OZ * 10) / 10 : undefined;
  return { grams: g ? Number(g[1]) : undefined, ml: mlValue };
}

const SERVINGS_PER = [
  /^(?:about|approx\.?|approximately|~)?\s*(\d+(?:[.,]\d+)?)\s*serv\w*\s*(?:per|\/)\s*(?:cont\w*|pack\w*|box|bag|bottle|jar)/i,
  /^serv\w*\s*(?:per|\/)\s*(?:cont\w*|pack\w*|box|bag|bottle|jar)\s*[:=]?\s*(?:about|approx\.?|approximately|~)?\s*(\d+(?:[.,]\d+)?)/i,
  /^portions?\s*(?:per|par)\s*(?:pack\w*|emballage)\s*[:=]?\s*(?:about|approx\.?|~)?\s*(\d+(?:[.,]\d+)?)/i,
];

const SERVING_SIZE = [
  /^serv\w*\s*size\s*[:=]?\s*(.+)$/i,
  /^portion(?:\s*size)?\s*[:=]\s*(.+)$/i,
  /^portion\s+(\d.*)$/i,
  /^serving\s*[:=]\s*(.+)$/i,
  /^portion\s*:\s*(.+)$/i,
];

/** Bilingual labels print "1 cup (250 mL) / 1 tasse (250 mL)"; keep the first half. */
const firstLanguage = (s: string) => s.split(/\s+\/\s+(?=[A-Za-zÀ-ÿ\d])/)[0].trim();

/**
 * Reads a serving line ("Serving size 2/3 cup (55g)", "8 servings per container",
 * "Servings Per Container: about 30"). Returns undefined when the line is something else.
 */
export function parseServingLine(text: string): ServingParse | undefined {
  for (const re of SERVINGS_PER) {
    const m = text.match(re);
    if (!m) continue;
    const n = num(m[1]);
    if (n !== undefined) return { perContainer: n };
  }
  for (const re of SERVING_SIZE) {
    const m = text.match(re);
    if (!m) continue;
    const label = firstLanguage(m[1]).replace(/[.;,]+$/, '');
    if (label === '') return undefined;
    return { label, ...servingAmounts(label) };
  }
  return undefined;
}

/** A serving named in a column header: "Per 1 cup (250 mL)", "Per 30g portion", "pour 1 tasse". */
export function servingFromHeader(text: string): ServingParse | undefined {
  const m = text.match(/^(?:amount\s+)?(?:per|pour|par)\s+(?!100\s*(?:g|ml)\b)(.+)$/i);
  if (!m) return undefined;
  const label = firstLanguage(m[1])
    .replace(/\s*%.*$/, '')
    .replace(/^(?:serving|portion)\s*/i, '')
    .replace(/\s*(?:serving|portion)$/i, '')
    .replace(/^\((.*)\)$/, '$1')
    .trim();
  if (!/\d/.test(label)) return undefined;
  return { label, ...servingAmounts(label) };
}

/**
 * Serving info written in parentheses after a food name: "Sandwich (226g, 1 sandwich)".
 * The weight is the grams; the rest ("1 sandwich") is the label.
 */
export function servingFromParen(text: string): ServingParse | undefined {
  const m = text.match(/\(([^()]*\d[^()]*)\)/);
  if (!m) return undefined;
  const inner = m[1].trim();
  const amounts = servingAmounts(inner);
  if (amounts.grams === undefined && amounts.ml === undefined) return undefined;
  const label = inner
    .split(/\s*,\s*/)
    .filter((p) => !/^\d+(?:\.\d+)?\s*(?:g|grams?|gr|ml|fl\.?\s*oz\.?|fluid\s+ounces?)(?![a-z])/i.test(p.trim()))
    .join(', ')
    .trim();
  return { label: label === '' ? undefined : label, ...amounts };
}

export function mergeServing(a: ServingParse, b: ServingParse | undefined): ServingParse {
  if (!b) return a;
  return {
    label: a.label ?? b.label,
    grams: a.grams ?? b.grams,
    ml: a.ml ?? b.ml,
    perContainer: a.perContainer ?? b.perContainer,
  };
}
