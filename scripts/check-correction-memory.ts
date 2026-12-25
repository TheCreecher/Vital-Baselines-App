/**
 * Correction memory: unit-family guards, outlier rejection, snippet matching, quarantine and
 * the v3 → v4 nutrition migration. Run with: bun scripts/check-correction-memory.ts
 */
import {
  compatibleUnits,
  correctionsFromReview,
  findCorrection,
  findCorrectionForLine,
  metricLabel,
  normalizeSnippet,
  rememberedEdits,
  unitFamily,
  validateCorrection,
  type CorrectionInput,
} from '../src/features/nutrition/utils/correction-memory';
import { migrateNutrition } from '../src/features/nutrition/utils/nutrition-migrate';
import type { CorrectionMemory } from '../src/features/nutrition/types/nutrition';
import type { ParseResult, ReviewState } from '../src/features/nutrition/types/parse';

let failures = 0;
let passes = 0;
function check(label: string, ok: boolean, detail = '') {
  if (ok) {
    passes++;
    return;
  }
  failures++;
  console.error(`FAIL ${label}${detail === '' ? '' : `\n     ${detail}`}`);
}

const P1 = 'seed-p1';
const P2 = 'seed-p2';
const AT = '2026-12-20T12:00:00.000Z';

const base: CorrectionInput = {
  rawSnippet: 'Protein 12 g',
  parsedValue: 12,
  parsedUnit: 'g',
  editedValue: 24,
  editedUnit: 'g',
  canonicalKey: 'macro:protein',
  sourceType: 'paste',
  profileID: P1,
};

// Unit families
check('g is mass', unitFamily('g') === 'mass');
check('mg is mass', unitFamily('mg') === 'mass');
check('ml is volume', unitFamily('ml') === 'volume');
check('kcal is energy', unitFamily('kcal') === 'energy');
check('serving is count', unitFamily('serving') === 'count');
check('empty is unknown', unitFamily('') === 'unknown');
check('g and kcal are incompatible', !compatibleUnits('g', 'kcal'));
check('g and mg are compatible', compatibleUnits('g', 'mg'));
check('unknown is compatible with anything', compatibleUnits('', 'g'));

// Validation
check('a normal edit passes', validateCorrection(base).ok);
check('negative is invalid', !validateCorrection({ ...base, editedValue: -1 }).ok);
check('NaN is invalid', !validateCorrection({ ...base, editedValue: Number.NaN }).ok);
const reasonOf = (c: ReturnType<typeof validateCorrection>) => (c.ok ? '' : c.reason);
check('grams to calories is refused', reasonOf(validateCorrection({ ...base, editedUnit: 'kcal' })) === 'unit-family');
check('a 100x jump is an outlier', reasonOf(validateCorrection({ ...base, editedValue: 1200 })) === 'outlier');
check('a 20x jump is an outlier', reasonOf(validateCorrection({ ...base, editedValue: 240 })) === 'outlier');
check('a 10x jump passes', validateCorrection({ ...base, editedValue: 120 }).ok);
check('a value above the metric ceiling is an outlier', reasonOf(validateCorrection({ ...base, canonicalKey: 'calories', parsedValue: 590, parsedUnit: 'kcal', editedValue: 6000, editedUnit: 'kcal' })) === 'outlier');
check('a zero parsed value with a plausible edit passes', validateCorrection({ ...base, parsedValue: 0, editedValue: 5 }).ok);

// Snippet normalization
check('snippet trims and collapses', normalizeSnippet('  Protein   12 g  ') === 'protein 12 g');
check('snippet strips edge punctuation', normalizeSnippet('— Protein 12 g;') === 'protein 12 g');

// Matching
const rule: CorrectionMemory = {
  id: 'cor_seed1',
  rawSnippet: 'Protein 12 g',
  parsedValue: 12,
  parsedUnit: 'g',
  editedValue: 24,
  editedUnit: 'g',
  canonicalKey: 'macro:protein',
  sourceType: 'paste',
  profileID: P1,
  createdAt: AT,
  updatedAt: AT,
  uses: 1,
};
const list = [rule];
check('exact match finds the rule', findCorrection(list, { snippet: 'protein 12 g', canonicalKey: 'macro:protein', sourceType: 'paste', profileID: P1 })?.id === 'cor_seed1');
check('a different metric misses', findCorrection(list, { snippet: 'Protein 12 g', canonicalKey: 'macro:fat', sourceType: 'paste', profileID: P1 }) === undefined);
check('a different source misses', findCorrection(list, { snippet: 'Protein 12 g', canonicalKey: 'macro:protein', sourceType: 'scan', profileID: P1 }) === undefined);
check('a different profile misses', findCorrection(list, { snippet: 'Protein 12 g', canonicalKey: 'macro:protein', sourceType: 'paste', profileID: P2 }) === undefined);
check('a quarantined rule is ignored', findCorrection([{ ...rule, quarantined: true }], { snippet: 'Protein 12 g', canonicalKey: 'macro:protein', sourceType: 'paste', profileID: P1 }) === undefined);
check('line lookup finds a single rule', findCorrectionForLine(list, { snippet: 'Protein 12 g', sourceType: 'paste', profileID: P1 })?.id === 'cor_seed1');
check('line lookup refuses two rules for one line', findCorrectionForLine([rule, { ...rule, id: 'cor_seed2', canonicalKey: 'macro:fat' }], { snippet: 'Protein 12 g', sourceType: 'paste', profileID: P1 }) === undefined);

// Remembered edits on a parsed result
const result = {
  rows: [
    { id: 'r1', key: 'macro:protein', label: 'Protein', unit: 'g', line: 'Protein 12 g', value: 12, values: { default: 12 }, raw: '12 g', badges: [], derived: false },
    { id: 'r2', key: 'macro:fat', label: 'Fat', unit: 'g', line: 'Fat 4 g', value: 4, values: { default: 4 }, raw: '4 g', badges: [], derived: false },
  ],
  columns: [{ id: 'default', label: '' }],
  flags: [],
  unmatched: [],
} as unknown as ParseResult;
const applied = rememberedEdits(result, list, { profileID: P1, sourceType: 'paste' });
check('remembered edit prefills the matching row', applied.edits.r1 === '24');
check('remembered edit leaves other rows alone', applied.edits.r2 === undefined);
check('remembered edit reports its rule id', applied.ids.r1 === 'cor_seed1');

// Corrections from a review
const review: ReviewState = { column: 'default', edits: { r1: '24', r2: '4' }, multiplier: 1, excluded: {}, conflictPick: {}, formPick: {}, dvConvert: {} };
const recorded = correctionsFromReview(result, review, { profileID: P1, sourceType: 'paste' });
check('only changed rows become corrections', recorded.length === 1 && recorded[0].canonicalKey === 'macro:protein');
check('the correction keeps the parsed value', recorded[0]?.parsedValue === 12);
check('the correction keeps the edited value', recorded[0]?.editedValue === 24);
check('the correction keeps the source', recorded[0]?.sourceType === 'paste');

// Labels
check('macro label', metricLabel('macro:protein') === 'Protein');
check('micro label', metricLabel('micro:sodium') === 'Sodium');

// Migration v3 → v4 adds corrections without touching the rest
const v3 = { meals: [], saved: [], targets: {}, pasteAliases: {} };
const migrated = migrateNutrition(JSON.parse(JSON.stringify(v3)), 3, [P1], AT);
check('v3 migration adds an empty corrections list', Array.isArray(migrated.corrections) && migrated.corrections.length === 0);
const v4 = { ...v3, corrections: [rule] };
const kept = migrateNutrition(JSON.parse(JSON.stringify(v4)), 4, [P1], AT);
check('v4 migration keeps existing corrections', kept.corrections?.length === 1 && kept.corrections[0].id === 'cor_seed1');

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
