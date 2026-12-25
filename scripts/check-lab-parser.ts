/**
 * Fixture checks for the lab report text parser. Run with: bun scripts/check-lab-parser.ts
 * Every fixture is a hand-written layout modelled on how portals and lab PDFs print results; none is a real person's report.
 */
import { MARKERS } from '../src/features/labs/utils/lab-catalog';
import { resolveMarker } from '../src/features/labs/utils/lab-import/normalize';
import { assembleLines, type TextRun } from '../src/features/labs/utils/lab-import/pdf-text';
import { detectMultiColumnPaste, healWords, parseLabText, splitGlued } from '../src/features/labs/utils/lab-import/parse-text';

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

interface Expect {
  name: string;
  value: number;
  unit?: string;
  range?: string;
  comparator?: '<' | '>';
  flag?: string;
  key?: string;
}

const NOW = new Date(2026, 11, 7, 12);

function expectRows(label: string, text: string, want: Expect[], opts: { noRows?: string[]; skippedAtLeast?: number; labName?: string } = {}) {
  const r = parseLabText(text, NOW);
  for (const w of want) {
    const row = r.rows.find((x) => x.name === w.name);
    if (!row) {
      check(`${label}: row "${w.name}"`, false, `rows: ${JSON.stringify(r.rows.map((x) => `${x.name}=${x.comparator ?? ''}${x.value}`))}`);
      continue;
    }
    check(`${label}: ${w.name} value`, row.value === w.value, `got ${row.value}`);
    if (w.unit !== undefined) check(`${label}: ${w.name} unit`, row.unit === w.unit, `got "${row.unit}"`);
    if (w.range !== undefined) check(`${label}: ${w.name} range`, row.rangeText.replace(/\s+/g, '') === w.range.replace(/\s+/g, ''), `got "${row.rangeText}"`);
    if (w.comparator !== undefined) check(`${label}: ${w.name} comparator`, row.comparator === w.comparator, `got ${row.comparator}`);
    if (w.flag !== undefined) check(`${label}: ${w.name} flag`, row.flag === w.flag, `got ${row.flag}`);
    if (w.key !== undefined) {
      const m = resolveMarker(row.name, row.unit, MARKERS);
      check(`${label}: ${w.name} → ${w.key}`, m !== undefined && 'key' in m && m.key === w.key, `got ${JSON.stringify(m)}`);
    }
  }
  for (const bad of opts.noRows ?? []) {
    check(`${label}: no row "${bad}"`, !r.rows.some((x) => x.name.toLowerCase() === bad.toLowerCase()), `rows: ${r.rows.map((x) => x.name).join(', ')}`);
  }
  if (opts.skippedAtLeast !== undefined) check(`${label}: skipped ≥ ${opts.skippedAtLeast}`, r.skipped.length >= opts.skippedAtLeast, `got ${r.skipped.length}`);
  if (opts.labName !== undefined) check(`${label}: lab name`, r.labName === opts.labName, `got ${r.labName}`);
  return r;
}

// Glued tokens
check('glued 176mg/dL', JSON.stringify(splitGlued(['Glucose', '176mg/dL'])) === JSON.stringify(['Glucose', '176', 'mg/dL']));
check('glued 3.03ratio', JSON.stringify(splitGlued(['Ratio', '3.03ratio'])) === JSON.stringify(['Ratio', '3.03', 'ratio']));
check('glued 110High', JSON.stringify(splitGlued(['Glucose', '110High'])) === JSON.stringify(['Glucose', '110', 'High']));
check('glued 6.9Low', JSON.stringify(splitGlued(['X', '6.9Low'])) === JSON.stringify(['X', '6.9', 'Low']));
for (const keep of ['10^3/uL', '10(3)/uL', 'x10E3/uL', '25-Hydroxy', '10E3/uL']) {
  check(`glued keeps ${keep}`, JSON.stringify(splitGlued(['A', keep])) === JSON.stringify(['A', keep]), JSON.stringify(splitGlued(['A', keep])));
}
check('glued keeps leading 25OH', splitGlued(['25OH', 'Vitamin', 'D'])[0] === '25OH');
check('glued keeps leading 250H', splitGlued(['250H,', 'vitamin', 'D'])[0] === '250H,');

expectRows('glued rows', 'Glucose 176mg/dL 70-99 H\nChol/HDL Ratio 3.03ratio 0.0-5.0\nTriglycerides 110High <150 mg/dL', [
  { name: 'Glucose', value: 176, unit: 'mg/dL', range: '70-99', flag: 'H', key: 'glucose' },
  { name: 'Chol/HDL Ratio', value: 3.03, unit: 'ratio', key: 'chol_hdl' },
  { name: 'Triglycerides', value: 110, flag: 'H', range: '<150', key: 'trig' },
]);

// Stacked portal layout, with label lines and range echoes
const stacked = `CentraCare Health
COMPREHENSIVE METABOLIC PANEL(COMP)
Collected: 11/14/2026 7:42 AM
Glucose, Bld
Value
110
Normal range: 70 - 99 mg/dL
70
99
High
Urea Nitrogen
Normal range: 6 - 20 mg/dL
14
6
20
Glom Filt Rate, Estimated
>60
Normal range: >59 mL/min/1.73m2
Cholesterol, HDL
Value
45
Normal range: >39 mg/dL
39
Total Bilirubin
0.6
mg/dL
0.2-1.2`;
const st = expectRows(
  'stacked',
  stacked,
  [
    { name: 'Glucose, Bld', value: 110, unit: 'mg/dL', range: '70 - 99', flag: 'H', key: 'glucose' },
    { name: 'Urea Nitrogen', value: 14, range: '6 - 20', key: 'bun' },
    { name: 'Glom Filt Rate, Estimated', value: 60, comparator: '>', range: '>59', key: 'egfr' },
    { name: 'Cholesterol, HDL', value: 45, range: '>39', key: 'hdl' },
    { name: 'Total Bilirubin', value: 0.6, unit: 'mg/dL', range: '0.2-1.2', key: 'bilirubin' },
  ],
  { noRows: ['Value', 'Normal range', 'COMPREHENSIVE METABOLIC PANEL(COMP)', 'High'], labName: 'CentraCare' },
);
check('stacked: echoes skipped', st.skipped.filter((s) => s.reason === 'echo').length >= 4, JSON.stringify(st.skipped));
check('stacked: heading skipped', st.skipped.some((s) => s.reason === 'heading'), JSON.stringify(st.skipped));
check('stacked: row count', st.rows.length === 5, st.rows.map((r) => r.name).join(', '));
check('stacked: date', st.dateFound && st.date.getMonth() === 10 && st.date.getDate() === 14);

// Quest single-line with ATP III legend afterward
const quest = `Quest Diagnostics
Test Name In Range Out Of Range Reference Range Lab
CHOLESTEROL, TOTAL 212 H <200 mg/dL
HDL CHOLESTEROL 52 > OR = 40 mg/dL
TRIGLYCERIDES 160 H <150 mg/dL
LDL-CHOLESTEROL 129 H mg/dL (calc)
Desirable range <100 mg/dL for primary prevention
CHOL/HDLC RATIO 4.1 <5.0 (calc)
NON HDL CHOLESTEROL 160 H <130 mg/dL (calc)
For patients with diabetes plus 1 major ASCVD risk
ATP III Classification
Optimal <100
Near or above optimal 100-129
Borderline high 130-159
High 160-189
Very high >=190
HEMOGLOBIN A1c 5.9 H <5.7 % of total Hgb
Prediabetes 5.7-6.4
Diabetes >=6.5`;
expectRows(
  'quest',
  quest,
  [
    { name: 'CHOLESTEROL, TOTAL', value: 212, flag: 'H', range: '<200', key: 'total_chol' },
    { name: 'HDL CHOLESTEROL', value: 52, key: 'hdl' },
    { name: 'TRIGLYCERIDES', value: 160, flag: 'H', key: 'trig' },
    { name: 'LDL-CHOLESTEROL', value: 129, key: 'ldl' },
    { name: 'CHOL/HDLC RATIO', value: 4.1, key: 'chol_hdl' },
    { name: 'NON HDL CHOLESTEROL', value: 160, key: 'non_hdl' },
    { name: 'HEMOGLOBIN A1c', value: 5.9, flag: 'H', key: 'a1c' },
  ],
  { noRows: ['Optimal', 'Near or above optimal', 'Borderline high', 'High', 'Very high', 'Prediabetes', 'Diabetes', 'Desirable range'], labName: 'Quest Diagnostics' },
);

// Martin-Hopkins grid
const mh = `LDL Chol Calc (Martin-Hopkins) 98 0-99 mg/dL
Martin-Hopkins LDL-C estimation table
Non-HDL-C <100 100-129 130-159 160-189
Triglycerides <100 100-149 150-199 200-399
3.5 3.4 3.3 3.2
4.3 4.1 4.0 3.9
Hemoglobin A1c 5.4 4.8-5.6 %`;
expectRows(
  'martin-hopkins',
  mh,
  [
    { name: 'LDL Chol Calc (Martin-Hopkins)', value: 98, key: 'ldl' },
    { name: 'Hemoglobin A1c', value: 5.4, key: 'a1c' },
  ],
  { noRows: ['Non-HDL-C', 'Triglycerides'], skippedAtLeast: 4 },
);

// A1c / eAG correlation table
const a1c = `Hemoglobin Alc 6.1 % 4.0-5.6
Estimated Average Glucose 128 mg/dL
HbA1c (%) eAG (mg/dL)
5 97
6 126
7 154
8 183`;
expectRows(
  'a1c-eag',
  a1c,
  [
    { name: 'Hemoglobin Alc', value: 6.1, unit: '%', key: 'a1c' },
    { name: 'Estimated Average Glucose', value: 128, key: 'eag' },
  ],
  { skippedAtLeast: 4 },
);

// eGFR one-sided value and KDIGO legend
const egfr = `eGFR
>60
mL/min/1.73m2
>=60
G1 Normal or high >=90
G2 Mildly decreased 60-89
G3a Mildly to moderately decreased 45-59`;
expectRows('egfr', egfr, [{ name: 'eGFR', value: 60, comparator: '>', key: 'egfr' }], { noRows: ['G1 Normal or high', 'G2 Mildly decreased'] });

// Differential: bare names resolved by unit, short names and abs. count
const diff = `Carilion Clinic Laboratory
% Neutrophils 58 % 40-70
Abs Neutrophils 3.2 K/uL 1.5-7.8
Neutrophils 3.1 x10E3/uL 1.4-7.0
Lymphocytes 30 % 20-40
polys, abs. count 3.0 10^3/uL
lymphs 28 %
WBC Count, Corrected 5.6 10(3)/uL 4.0-10.0
Platelets 250 10^3/uL 150-400
250H, vitamin D 34 ng/mL 30-100
Osmolality Calc 289 mOsm/kg
eCrCl (Rx) - Adults 112 mL/min`;
expectRows(
  'differential',
  diff,
  [
    { name: '% Neutrophils', value: 58, key: 'neut_pct' },
    { name: 'Abs Neutrophils', value: 3.2, key: 'neut_abs' },
    { name: 'Neutrophils', value: 3.1, unit: 'K/µL', key: 'neut_abs' },
    { name: 'Lymphocytes', value: 30, key: 'lymph_pct' },
    { name: 'polys, abs. count', value: 3.0, key: 'neut_abs' },
    { name: 'lymphs', value: 28, key: 'lymph_pct' },
    { name: 'WBC Count, Corrected', value: 5.6, unit: 'K/µL', key: 'wbc' },
    { name: 'Platelets', value: 250, key: 'plt' },
    { name: '250H, vitamin D', value: 34, key: 'vitd' },
    { name: 'Osmolality Calc', value: 289, key: 'osmolality' },
    { name: 'eCrCl (Rx) - Adults', value: 112, key: 'ecrcl' },
  ],
  { labName: 'Carilion Clinic' },
);

// A bare name with no unit stays ambiguous for the person to choose
const amb = resolveMarker('Neutrophils', '', MARKERS);
check('ambiguous bare Neutrophils', amb !== undefined && 'ambiguous' in amb && amb.ambiguous.includes('neut_pct') && amb.ambiguous.includes('neut_abs'), JSON.stringify(amb));

// Privia label lines on the same line as the value
expectRows('privia', 'Privia Health\nUric Acid\nResult: 6.2 mg/dL\nReference range: 3.4-7.0', [{ name: 'Uric Acid', value: 6.2, range: '3.4-7.0', key: 'uric' }], {
  labName: 'Privia Health',
  noRows: ['Result', 'Reference range'],
});

/* ------------------------------------------------------------------ v0.5.1 layout and Privia regressions */

let order = 0;
const SIZE = 10;
/** Lay out words as runs: each item is [x, text]; one word per run, 0.5 em per character. */
function line(y: number, items: [number, string][]): TextRun[] {
  const out: TextRun[] = [];
  for (const [x0, text] of items) {
    let x = x0;
    for (const w of text.split(' ')) {
      out.push({ x, y, end: x + w.length * 0.5 * SIZE, size: SIZE, text: w, positioned: true, estimated: false, order: order++ });
      x += (w.length + 1) * 0.5 * SIZE;
    }
  }
  return out;
}
/** One run per glyph, the way some portals draw text, with no space runs between letters of a word. */
function glyphs(y: number, x0: number, text: string): TextRun[] {
  const out: TextRun[] = [];
  let x = x0;
  for (const ch of text) {
    if (ch !== ' ') out.push({ x, y, end: x + 0.5 * SIZE, size: SIZE, text: ch, positioned: true, estimated: false, order: order++ });
    x += 0.5 * SIZE;
  }
  return out;
}

// MyChart / Epic two-column result grid: left column first, then the right one
const grid = assembleLines([
  ...line(700, [[40, 'Component Results']]),
  ...line(680, [[40, 'Sodium'], [300, 'Potassium']]),
  ...line(665, [[40, 'Normal range: 136 - 146 mmol/L'], [300, 'Normal range: 3.5 - 5.1 mmol/L']]),
  ...line(650, [[40, 'Value'], [300, 'Value']]),
  ...line(635, [[40, '137'], [300, '3.8']]),
  ...line(610, [[40, 'Chloride'], [300, 'Carbon Dioxide']]),
  ...line(595, [[40, 'Normal range: 98 - 107 mmol/L'], [300, 'Normal range: 22 - 29 mmol/L']]),
  ...line(580, [[40, 'Value'], [300, 'Value']]),
  ...line(565, [[40, '103'], [300, '25']]),
]);
check('grid: no merged range lines', !grid.includes('mmol/L Normal range'), grid);
check('grid: no merged values', !/\b137 3\.8\b/.test(grid), grid);
check('grid: left column before right', grid.indexOf('Sodium') < grid.indexOf('Potassium') && grid.indexOf('103') < grid.indexOf('Potassium'), grid);
expectRows('grid parse', `MyChart\n${grid}`, [
  { name: 'Sodium', value: 137, range: '136 - 146', key: 'sodium' },
  { name: 'Potassium', value: 3.8, range: '3.5 - 5.1', key: 'potassium' },
  { name: 'Chloride', value: 103, range: '98 - 107', key: 'chloride' },
  { name: 'Carbon Dioxide', value: 25, range: '22 - 29' },
]);

// An ordinary one-column table must not be split at its value column
const table = assembleLines([
  ...line(700, [[40, 'Glucose'], [200, '92'], [260, 'mg/dL'], [340, '70-99']]),
  ...line(685, [[40, 'Urea Nitrogen'], [200, '14'], [260, 'mg/dL'], [340, '6-20']]),
  ...line(670, [[40, 'Creatinine'], [200, '0.9'], [260, 'mg/dL'], [340, '0.6-1.3']]),
  ...line(655, [[40, 'Calcium'], [200, '9.4'], [260, 'mg/dL'], [340, '8.6-10.3']]),
]);
check('table: rows stay whole', table.split('\n')[0] === 'Glucose 92 mg/dL 70-99', table);

// Privia: the note box beside the results stays apart from the result names
const sidebar = assembleLines([
  ...line(720, [[40, 'Privia Medical Group']]),
  ...line(700, [[40, '250H, vitamin D'], [330, 'questions about your results,']]),
  ...line(685, [[40, '33 NG/mL'], [330, 'please call the office or send']]),
  ...line(670, [[40, '30 100'], [330, 'a message through the portal.']]),
  ...line(655, [[40, 'June 27, 2022'], [330, 'Thanks for coming in today.']]),
]);
check('sidebar: name not merged', /^250H, vitamin D$/m.test(sidebar), sidebar);
check('sidebar: value not merged', /^33 NG\/mL$/m.test(sidebar), sidebar);
const sb = expectRows('sidebar parse', sidebar, [{ name: '250H, vitamin D', value: 33, key: 'vitd' }], { labName: 'Privia Medical Group' });
check('sidebar: date June 27, 2022', sb.dateFound && sb.date.getFullYear() === 2022 && sb.date.getMonth() === 5 && sb.date.getDate() === 27, String(sb.date));
check('sidebar: no note rows', !sb.rows.some((r) => /question|portal|thanks|message/i.test(r.name)), sb.rows.map((r) => r.name).join(', '));

const a1cNote = assembleLines([
  ...line(720, [[40, 'Privia Medical Group']]),
  ...line(700, [[40, 'Hemoglobin A1C'], [330, 'The results of your recent tests']]),
  ...line(685, [[40, '5.5 %'], [330, 'are listed here. Please read the']]),
  ...line(670, [[40, '<5.7'], [330, 'notes from your care team below.']]),
  ...line(655, [[40, 'February 4, 2026'], [330, 'We are glad to help with any']]),
]);
const an = expectRows('a1c sidebar parse', a1cNote, [{ name: 'Hemoglobin A1C', value: 5.5, unit: '%', range: '<5.7', key: 'a1c' }]);
check('a1c sidebar: date Feb 4, 2026', an.dateFound && an.date.getFullYear() === 2026 && an.date.getMonth() === 1 && an.date.getDate() === 4, String(an.date));
check('a1c sidebar: no note rows', !an.rows.some((r) => /results of|listed|notes|glad/i.test(r.name)), an.rows.map((r) => r.name).join(', '));

// Per-glyph text: doubled letters and range digits stay whole
const glyphText = assembleLines([...glyphs(700, 40, 'Potassium 4.1 mmol/L 3.5-5.1'), ...glyphs(685, 40, 'Glucose 92 mg/dL 70-99'), ...glyphs(670, 40, 'Carbon Dioxide 25 mmol/L 22-29')]);
check('glyphs: potassium whole', glyphText.includes('Potassium'), glyphText);
check('glyphs: 70-99 whole', glyphText.includes('70-99'), glyphText);
check('glyphs: 22-29 whole', glyphText.includes('22-29'), glyphText);

// Word healing for split glyph runs
for (const [raw, want] of [
  ['potas ium 4.1 mmol/L', 'potassium 4.1 mmol/L'],
  ['nucleated red blood cel s 0 /100 WBC', 'nucleated red blood cells 0 /100 WBC'],
  ['Col ected on Nov 14, 2026', 'Collected on Nov 14, 2026'],
  ['chemical y', 'chemically'],
  ['as se n', 'as seen'],
  ['bet er ac uracy', 'better accuracy'],
] as [string, string][]) {
  const got = healWords(raw);
  check(`heal "${raw}"`, got === want, got);
}
expectRows('healed names', 'potas ium 4.1 mmol/L 3.5-5.1\nnucleated red blood cel s 0 /100 WBC', [
  { name: 'potassium', value: 4.1, key: 'potassium' },
  { name: 'nucleated red blood cells', value: 0, key: 'nrbc_per100' },
]);

// Privia cutoffs and slider ends never become the value, and never overwrite a reading with a unit
const privia = `Privia Medical Group
Cholesterol, Total
<200
176 mg/dL
HDL Cholesterol
>=40
58 mg/dL
Triglycerides
<150
72
mg/dL
LDL Cholesterol
<100
102 mg/dL
Non-HDL Cholesterol
<130
118 mg/dL
Bilirubin, Total
<1.2
0.4 mg/dL
ALT
<41
28 U/L
eGFR
>=60
134 mL/min
Albumin
21 100
4.4 g/dL
WBC
3.66 10.6
6.1 K/uL
Hemoglobin
12 16.9
14.2 g/dL
Glucose
70-99
92 mg/dL
Result status: Final
Result date: Feb 4, 2026
Authorizing provider: Office
Specimens: Blood
Resulting lab: Privia Lab
CLIA # 12D3456789
1200 Main Street
Sartell MN 56377
MyChart® licensed from Epic Systems Corporation © 1999 - 2026`;
const pv = expectRows(
  'privia cutoffs',
  privia,
  [
    { name: 'Cholesterol, Total', value: 176, unit: 'mg/dL', range: '<200', key: 'total_chol' },
    { name: 'HDL Cholesterol', value: 58, unit: 'mg/dL', key: 'hdl' },
    { name: 'Triglycerides', value: 72, unit: 'mg/dL', key: 'trig' },
    { name: 'LDL Cholesterol', value: 102, unit: 'mg/dL', key: 'ldl' },
    { name: 'Non-HDL Cholesterol', value: 118, unit: 'mg/dL', key: 'non_hdl' },
    { name: 'Bilirubin, Total', value: 0.4, unit: 'mg/dL', key: 'bilirubin' },
    { name: 'ALT', value: 28, unit: 'U/L', key: 'alt' },
    { name: 'eGFR', value: 134, key: 'egfr' },
    { name: 'Albumin', value: 4.4, unit: 'g/dL' },
    { name: 'WBC', value: 6.1, key: 'wbc' },
    { name: 'Hemoglobin', value: 14.2, unit: 'g/dL' },
    { name: 'Glucose', value: 92, range: '70-99', key: 'glucose' },
  ],
  { labName: 'Privia Medical Group', noRows: ['Result status: Final', 'Result status', 'Result date', 'Authorizing provider', 'Specimens', 'Resulting lab', 'CLIA #', 'Sartell MN', 'Main Street'] },
);
check('privia: no unit holds a number', pv.rows.every((r) => !/\d/.test(r.unit) || /^(10|x10|mL\/min\/1\.73)/i.test(r.unit)), pv.rows.map((r) => `${r.name}:${r.unit}`).join(', '));
check('privia: no footer or address rows', !pv.rows.some((r) => /mychart|epic|sartell|street|clia|status|provider|specimen/i.test(r.name)), pv.rows.map((r) => r.name).join(', '));
check('privia: date from Result date', pv.dateFound && pv.date.getFullYear() === 2026 && pv.date.getMonth() === 1, String(pv.date));
check('privia: Medical Group name', parseLabText('Privia Medical Group\nUric Acid 6.2 mg/dL', NOW).labName === 'Privia Medical Group');

// Standalone dates and split date fragments
const df = parseLabText('Sep 02, 2026\nSodium 140 mmol/L 136-145', NOW);
check('standalone date Sep 02, 2026', df.dateFound && df.date.getMonth() === 8 && df.date.getDate() === 2, String(df.date));
const frag = expectRows('date fragment', 'Privia\nJune 27,\n2022\nVitamin D, 25-Hydroxy\n33 NG/mL\n30 100', [{ name: 'Vitamin D, 25-Hydroxy', value: 33, key: 'vitd' }], { noRows: ['June', 'June 27,'] });
check('date fragment joined', frag.dateFound && frag.date.getFullYear() === 2022 && frag.date.getMonth() === 5, String(frag.date));

// Comparators, printed qualitative results and report metadata
const meta = `CentraCare Laboratory
Ordering Provider: A. Rivera, MD
Collected: 11/14/2026 7:42 AM
Hepatitis B Surface Antigen Nonreactive Negative
HIV-1/2 Antigen/Antibody Nonreactive Nonreactive
Vitamin D, 25-Hydroxy <0.5 ng/mL 30-100
eGFR >=60 mL/min/1.73
Ferritin >100 ng/mL 15-150
Vitamin B12 <=200 pg/mL 200-900
Glucose 95 mg/dL 65-99 H`;
const mr = parseLabText(meta, NOW);
const rowOf = (name: string) => mr.rows.find((x) => x.name === name);
check('meta: <0.5 keeps value and <', rowOf('Vitamin D, 25-Hydroxy')?.value === 0.5 && rowOf('Vitamin D, 25-Hydroxy')?.comparator === '<', JSON.stringify(rowOf('Vitamin D, 25-Hydroxy')));
check('meta: >=60 keeps value and >=', rowOf('eGFR')?.value === 60 && rowOf('eGFR')?.comparator === '>=', JSON.stringify(rowOf('eGFR')));
check('meta: >100 keeps value and >', rowOf('Ferritin')?.value === 100 && rowOf('Ferritin')?.comparator === '>', JSON.stringify(rowOf('Ferritin')));
check('meta: <=200 keeps value and <=', rowOf('Vitamin B12')?.value === 200 && rowOf('Vitamin B12')?.comparator === '<=', JSON.stringify(rowOf('Vitamin B12')));
check('meta: qualitative Nonreactive', rowOf('Hepatitis B Surface Antigen')?.textValue === 'Nonreactive' && rowOf('Hepatitis B Surface Antigen')?.value === undefined, JSON.stringify(rowOf('Hepatitis B Surface Antigen')));
check('meta: qualitative second row', rowOf('HIV-1/2 Antigen/Antibody')?.textValue === 'Nonreactive', JSON.stringify(rowOf('HIV-1/2 Antigen/Antibody')));
check('meta: printed flag kept', rowOf('Glucose')?.flag === 'H', JSON.stringify(rowOf('Glucose')));
check('meta: ordering clinician', mr.orderingClinician === 'A. Rivera, MD', String(mr.orderingClinician));
check('meta: collected date & time', mr.collectedAt === '11/14/2026 7:42 AM', String(mr.collectedAt));
check('meta: facility name', mr.labName === 'CentraCare', String(mr.labName));

for (const q of ['Negative', 'Positive', 'Trace', 'Not detected', 'Detected', 'Indeterminate', 'Pending', 'Reactive', 'Nonreactive']) {
  const qr = parseLabText(`Urine Protein ${q}`, NOW);
  check(`qualitative: ${q}`, qr.rows[0]?.textValue === q && qr.rows[0]?.value === undefined, JSON.stringify(qr.rows[0]));
}

const multiCol = `Glucose 95 mg/dL 65-99 H Sodium 140 mmol/L 136-145
Potassium 4.1 mmol/L 3.5-5.1 Chloride 102 mmol/L 98-107
CO2 24 mmol/L 22-29 Anion Gap 12 mmol/L 7-16`;
check('multi-column: warning fires', detectMultiColumnPaste(multiCol));
check('multi-column: single column does not', !detectMultiColumnPaste('Glucose 95 mg/dL 65-99\nSodium 140 mmol/L 136-145\nPotassium 4.1 mmol/L 3.5-5.1'));
check('multi-column: qualitative report does not', !detectMultiColumnPaste(meta));

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
