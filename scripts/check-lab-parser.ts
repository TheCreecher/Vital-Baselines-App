/**
 * Fixture checks for the lab report text parser. Run with: bun scripts/check-lab-parser.ts
 * Every fixture is a hand-written layout modelled on how portals and lab PDFs print results; none is a real person's report.
 */
import { MARKERS } from '../src/features/labs/utils/lab-catalog';
import { resolveMarker } from '../src/features/labs/utils/lab-import/normalize';
import { parseLabText, splitGlued } from '../src/features/labs/utils/lab-import/parse-text';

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

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
