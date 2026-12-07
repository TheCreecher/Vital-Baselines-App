/**
 * Checks that printed lab names resolve to the intended catalog marker. Run with: bun scripts/check-lab-aliases.ts
 * A folded name shared by two markers is only allowed when it is listed in SHARED, where the printed unit decides.
 */
import { MARKERS } from '../src/features/labs/utils/lab-catalog';
import { foldName, resolveMarker } from '../src/features/labs/utils/lab-import/normalize';

let failures = 0;
let passes = 0;

function check(label: string, ok: boolean, detail = '') {
  if (ok) {
    passes++;
    return;
  }
  failures++;
  console.error(`FAIL ${label}${detail === '' ? '' : `  (${detail})`}`);
}

/** Printed name, the unit printed beside it ('' for none), and the marker it must land on. */
const EXPECT: [string, string, string][] = [
  ['COMPREHENSIVE METABOLIC PANEL(COMP)', '', ''],
  ['Urea Nitrogen', 'mg/dL', 'bun'],
  ['Glucose, Bld', 'mg/dL', 'glucose'],
  ['Glucose, Plasma', 'mg/dL', 'glucose'],
  ['Total Bilirubin', 'mg/dL', 'bilirubin'],
  ['Alkaline Phosphatase, Serum', 'U/L', 'alp'],
  ['Alk Phosphatase', 'U/L', 'alp'],
  ['Albumin/Globulin', '', 'ag_ratio'],
  ['Osmolality Calc', 'mOsm/kg', 'osmolality'],
  ['Bun/Creatinine', '', 'bun_creat'],
  ['Glom Filt Rate, Estimated', 'mL/min/1.73m2', 'egfr'],
  ['GFR, Estim African American', '', 'egfr'],
  ['eGFR If NonAfricn Am', '', 'egfr'],
  ['eGFR If Africn Am', '', 'egfr'],
  ['Glomerular Filtration Rate', '', 'egfr'],
  ['eCrCl (Rx) - Adults', 'mL/min', 'ecrcl'],
  ['Uric Acid', 'mg/dL', 'uric'],
  ['WBC Count, Corrected', 'K/uL', 'wbc'],
  ['RBC Count', '', 'rbc'],
  ['Platelets', '', 'plt'],
  ['immature granulocytes', '%', 'ig_pct'],
  ['immature granulocytes', 'K/uL', 'ig_abs'],
  ['nucleated red blood cells', '/100 WBC', 'nrbc_per100'],
  ['nucleated red blood cells', 'K/uL', 'nrbc_abs'],
  ['% Neutrophils', '', 'neut_pct'],
  ['% Lymphocytes', '', 'lymph_pct'],
  ['% Monocytes', '', 'mono_pct'],
  ['% Eosinophils', '', 'eos_pct'],
  ['% Basophils', '', 'baso_pct'],
  ['Abs Neutrophils', '', 'neut_abs'],
  ['Abs Lymphocytes', '', 'lymph_abs'],
  ['Abs Monocytes', '', 'mono_abs'],
  ['Abs Eosinophils', '', 'eos_abs'],
  ['Abs Basophils', '', 'baso_abs'],
  ['polys', '%', 'neut_pct'],
  ['polys', 'K/uL', 'neut_abs'],
  ['polys, abs. count', '', 'neut_abs'],
  ['lymphs', '%', 'lymph_pct'],
  ['lymphs, abs. count', '', 'lymph_abs'],
  ['monos', '%', 'mono_pct'],
  ['monos, abs. count', '', 'mono_abs'],
  ['eos', '%', 'eos_pct'],
  ['eos, abs. count', '', 'eos_abs'],
  ['basos', '%', 'baso_pct'],
  ['basos, abs. count', '', 'baso_abs'],
  ['Neutrophils', '%', 'neut_pct'],
  ['Neutrophils', 'x10E3/uL', 'neut_abs'],
  ['250H, vitamin D', 'ng/mL', 'vitd'],
  ['25-Hydroxy Vitamin D', '', 'vitd'],
  ['Hemoglobin Alc', '%', 'a1c'],
  ['Estimated Average Glucose', 'mg/dL', 'eag'],
  ['Cholesterol, LDL (Calculated)', 'mg/dL', 'ldl'],
  ['Cholesterol, vLDL', 'mg/dL', 'vldl'],
  ['Cholesterol, HDL', 'mg/dL', 'hdl'],
  ['LDL-calc', 'mg/dL', 'ldl'],
  ['chol/HDL risk ratio', '', 'chol_hdl'],
  ['Chol/HDLC Ratio', '', 'chol_hdl'],
  ['LDLC/HDL risk ratio', '', 'ldl_hdl'],
  ['non-HDL cholesterol', 'mg/dL', 'non_hdl'],
  ['Non HDL Cholesterol', 'mg/dL', 'non_hdl'],
  // Names after the word-healing pass (PDF glyph runs split "potas ium", "cel s")
  ['potassium', 'mmol/L', 'potassium'],
  ['nucleated red blood cells', '/100 WBC', 'nrbc_per100'],
  ['Hemoglobin A1C', '%', 'a1c'],
  ['250H, vitamin D', 'NG/mL', 'vitd'],
  ['Carbon Dioxide', 'mmol/L', 'co2'],
];

/** Names deliberately shared by a percent and an absolute marker; the unit, or the person, decides. */
const SHARED = new Set(
  ['Neutrophils', 'Polys', 'Lymphocytes', 'Lymphs', 'Monocytes', 'Monos', 'Eosinophils', 'Eos', 'Basophils', 'Basos', 'Immature Granulocytes', 'IG', 'NRBC', 'Nucleated Red Blood Cells'].map(foldName),
);

for (const [name, unit, key] of EXPECT) {
  const r = resolveMarker(name, unit, MARKERS);
  if (key === '') {
    check(`"${name}" matches nothing`, r === undefined, JSON.stringify(r));
    continue;
  }
  check(`"${name}" [${unit}] → ${key}`, r !== undefined && 'key' in r && r.key === key, JSON.stringify(r));
}

// No accidental collisions: every folded name maps to one marker unless listed in SHARED.
const owners = new Map<string, Set<string>>();
for (const mk of MARKERS) {
  for (const n of [mk.label, mk.short ?? '', mk.key, ...(mk.aliases ?? [])]) {
    const f = foldName(n);
    if (f === '') continue;
    const set = owners.get(f) ?? new Set<string>();
    set.add(mk.key);
    owners.set(f, set);
  }
}
for (const [f, keys] of owners) {
  if (keys.size < 2) continue;
  check(`collision "${f}" only where allowed`, SHARED.has(f), [...keys].join(', '));
}

// Every marker has a tier.
for (const mk of MARKERS) check(`${mk.key} has tier`, mk.tier === 'core' || mk.tier === 'expanded');

console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
