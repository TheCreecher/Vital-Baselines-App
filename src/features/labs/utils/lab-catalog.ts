import type { MarkerDef, MarkerGroup, PanelDef, PanelID } from '@/features/labs/types/labs';
import { panelsFor } from '@/features/labs/utils/common-panels';

export const PANELS: PanelDef[] = [
  { id: 'cmp', title: 'Comprehensive Metabolic Panel (CMP)', short: 'CMP', tier: 'core', keyMarker: 'alt' },
  { id: 'lipid', title: 'Lipid Panel', short: 'Lipids', tier: 'core', keyMarker: 'ldl' },
  { id: 'a1c', title: 'Hemoglobin A1c', short: 'A1c', tier: 'core', keyMarker: 'a1c' },
  { id: 'cbc', title: 'Complete Blood Count (CBC)', short: 'CBC', tier: 'expanded', keyMarker: 'wbc' },
  { id: 'thyroid', title: 'Thyroid Panel', short: 'Thyroid', tier: 'expanded', keyMarker: 'tsh' },
  { id: 'metabolic', title: 'Metabolic, Kidney & Cardio', short: 'Metabolic', tier: 'expanded', keyMarker: 'hscrp' },
  { id: 'vitamins', title: 'Vitamins & Minerals', short: 'Vitamins', tier: 'expanded', keyMarker: 'vitd' },
  { id: 'hormones', title: 'Hormones', short: 'Hormones', tier: 'expanded', keyMarker: 'total_t' },
  { id: 'custom', title: 'Custom biomarkers', short: 'Custom', tier: 'expanded', keyMarker: '' },
];

/** Ratios and calculated values a report prints alongside the core markers. They sit under Expanded in the entry form. */
const CALCULATED = new Set(['anion_gap', 'bun_creat', 'globulin', 'ag_ratio', 'osmolality', 'ecrcl', 'vldl', 'non_hdl', 'chol_hdl', 'ldl_hdl', 'eag']);

const m = (panelID: PanelID, key: string, label: string, unit: string, low?: number, high?: number, o: Partial<MarkerDef> = {}): MarkerDef => ({
  panelID,
  key,
  label,
  unit,
  low,
  high,
  aliases: [],
  panels: panelsFor(key),
  tier: !CALCULATED.has(key) && (panelID === 'cmp' || panelID === 'lipid' || panelID === 'a1c' || (panelID === 'cbc' && o.group === 'Counts')) ? 'core' : 'expanded',
  ...o,
});

const cbc = (key: string, label: string, unit: string, group: MarkerGroup, low?: number, high?: number, o: Partial<MarkerDef> = {}) => m('cbc', key, label, unit, low, high, { group, ...o });

export const MARKERS: MarkerDef[] = [
  m('cmp', 'glucose', 'Glucose', 'mg/dL', 70, 99, { unitKind: 'glucose', digits: 0, aliases: ['Glucose, Serum', 'Glucose Fasting', 'Fasting Glucose', 'Blood Glucose', 'GLU', 'Glucose, Bld', 'Glucose, Blood', 'Glucose, Plasma', 'Glucose, Random'] }),
  m('cmp', 'bun', 'BUN', 'mg/dL', 7, 20, { digits: 0, aliases: ['Urea Nitrogen', 'Blood Urea Nitrogen', 'Urea Nitrogen (BUN)', 'Urea N', 'BUN, Serum'] }),
  m('cmp', 'creatinine', 'Creatinine', 'mg/dL', 0.74, 1.35, { digits: 2, aliases: ['Creatinine, Serum', 'Creat', 'CREA'] }),
  m('cmp', 'egfr', 'eGFR', 'mL/min/1.73m²', 60, undefined, { digits: 0, aliases: ['Estimated GFR', 'GFR Estimated', 'eGFR CKD-EPI', 'eGFR Non-Afr. American', 'eGFR (CKD-EPI 2021)', 'Glom Filt Rate, Estimated', 'GFR, Estim African American', 'GFR, Estimated', 'eGFR If NonAfricn Am', 'eGFR If Africn Am', 'eGFR Non-African American', 'eGFR African American', 'Glomerular Filtration Rate', 'eGFR (CKD-EPI)'] }),
  m('cmp', 'sodium', 'Sodium', 'mmol/L', 135, 145, { digits: 0, aliases: ['Na', 'Sodium, Serum'] }),
  m('cmp', 'potassium', 'Potassium', 'mmol/L', 3.5, 5.1, { aliases: ['K', 'Potassium, Serum'] }),
  m('cmp', 'chloride', 'Chloride', 'mmol/L', 98, 107, { digits: 0, aliases: ['Cl', 'Chloride, Serum'] }),
  m('cmp', 'co2', 'CO₂', 'mmol/L', 22, 29, { digits: 0, aliases: ['CO2', 'Carbon Dioxide', 'Carbon Dioxide, Total', 'Bicarbonate', 'HCO3', 'Total CO2'] }),
  m('cmp', 'calcium', 'Calcium', 'mg/dL', 8.6, 10.3, { aliases: ['Ca', 'Calcium, Serum', 'Calcium, Total'] }),
  m('cmp', 'protein', 'Total protein', 'g/dL', 6.0, 8.3, { aliases: ['Protein, Total', 'Total Protein, Serum', 'TP'] }),
  m('cmp', 'albumin', 'Albumin', 'g/dL', 3.5, 5.0, { aliases: ['Albumin, Serum', 'ALB'] }),
  m('cmp', 'bilirubin', 'Bilirubin', 'mg/dL', 0.1, 1.2, { aliases: ['Bilirubin, Total', 'Total Bilirubin', 'T. Bili', 'TBIL', 'Bilirubin Total'] }),
  m('cmp', 'alp', 'ALP', 'U/L', 44, 147, { digits: 0, aliases: ['Alkaline Phosphatase', 'Alk Phos', 'Alkaline Phosphatase, Serum', 'Alk Phosphatase', 'Alkaline Phosphatase (ALP)'] }),
  m('cmp', 'ast', 'AST', 'U/L', 10, 40, { digits: 0, aliases: ['AST (SGOT)', 'SGOT', 'Aspartate Aminotransferase'] }),
  m('cmp', 'alt', 'ALT', 'U/L', 10, 40, { digits: 0, aliases: ['ALT (SGPT)', 'SGPT', 'Alanine Aminotransferase'] }),
  m('cmp', 'anion_gap', 'Anion gap', 'mmol/L', 3, 11, { digits: 0, aliases: ['Anion Gap', 'AGAP', 'Anion Gap (Calc)'] }),
  m('cmp', 'bun_creat', 'BUN/Creatinine ratio', 'ratio', 6, 22, { digits: 0, short: 'BUN/Creat', aliases: ['BUN/Creatinine Ratio', 'BUN/Creat Ratio', 'Urea Nitrogen/Creatinine Ratio', 'BUN:Creatinine', 'B/C Ratio', 'Bun/Creatinine', 'BUN/Creatinine Ratio (Calc)'] }),
  m('cmp', 'globulin', 'Globulin', 'g/dL', 1.9, 3.7, { aliases: ['Globulin, Total', 'Globulin (Calc)', 'Calculated Globulin'] }),
  m('cmp', 'ag_ratio', 'A/G ratio', 'ratio', 1.1, 2.5, { aliases: ['Albumin/Globulin Ratio', 'A/G Ratio', 'Alb/Glob Ratio', 'A:G Ratio', 'Albumin/Globulin', 'Albumin/Globulin Ratio (Calc)'] }),
  m('cmp', 'osmolality', 'Osmolality', 'mOsm/kg', 275, 295, { digits: 0, aliases: ['Osmolality, Serum', 'Serum Osmolality', 'Osmolality (Calc)', 'Calculated Osmolality', 'Osmo', 'Osmolality Calc', 'Osmolality, Calculated'] }),
  m('cmp', 'ecrcl', 'Estimated creatinine clearance', 'mL/min', undefined, undefined, { digits: 0, short: 'eCrCl', aliases: ['eCrCl', 'Creatinine Clearance, Estimated', 'Est. Creatinine Clearance', 'CrCl (Cockcroft-Gault)', 'eCrCl (Rx) - Adults', 'eCrCl (Rx)'] }),

  m('lipid', 'total_chol', 'Total cholesterol', 'mg/dL', undefined, 200, { unitKind: 'cholesterol', digits: 0, aliases: ['Cholesterol, Total', 'Cholesterol', 'Total Cholesterol', 'CHOL', 'TC', 'Cholesterol, Total (Calc)'] }),
  m('lipid', 'ldl', 'LDL-C', 'mg/dL', undefined, 130, { unitKind: 'cholesterol', digits: 0, aliases: ['LDL Cholesterol', 'LDL-Cholesterol', 'LDL Chol Calc (NIH)', 'LDL Calculated', 'LDL Direct', 'LDL', 'Cholesterol, LDL (Calculated)', 'Cholesterol, LDL', 'LDL-calc', 'LDL Cholesterol Calc', 'LDL-Cholesterol (Calc)', 'LDL Chol Calc (Martin-Hopkins)'] }),
  m('lipid', 'hdl', 'HDL-C', 'mg/dL', 40, undefined, { unitKind: 'cholesterol', digits: 0, aliases: ['HDL Cholesterol', 'HDL-Cholesterol', 'HDL', 'Cholesterol, HDL', 'HDL-calc'] }),
  m('lipid', 'trig', 'Triglycerides', 'mg/dL', undefined, 150, { unitKind: 'triglycerides', digits: 0, aliases: ['Triglyceride', 'TRIG', 'TG', 'Triglycerides, Serum'] }),
  m('lipid', 'vldl', 'VLDL', 'mg/dL', 5, 40, { unitKind: 'cholesterol', digits: 0, aliases: ['VLDL Cholesterol', 'VLDL Cholesterol Cal', 'VLDL-C', 'Cholesterol, vLDL', 'VLDL Cholesterol Calc'] }),
  m('lipid', 'non_hdl', 'Non-HDL cholesterol', 'mg/dL', undefined, 130, { unitKind: 'cholesterol', digits: 0, short: 'Non-HDL', aliases: ['Non-HDL Cholesterol', 'Non HDL Chol', 'Non-HDL-C', 'Non-HDL', 'non-HDL cholesterol', 'Non HDL Cholesterol', 'Cholesterol, Non-HDL'] }),
  m('lipid', 'chol_hdl', 'Cholesterol/HDL ratio', 'ratio', undefined, 5.0, { short: 'Chol/HDL', aliases: ['Chol/HDL Ratio', 'Cholesterol/HDL Ratio', 'Total Chol/HDL Ratio', 'TC/HDL', 'T. Chol/HDL Ratio', 'chol/HDL risk ratio', 'Chol/HDLC Ratio', 'Cholesterol/HDL Risk Ratio'] }),
  m('lipid', 'ldl_hdl', 'LDL/HDL ratio', 'ratio', undefined, 3.5, { short: 'LDL/HDL', aliases: ['LDL/HDL Ratio', 'LDL:HDL', 'LDLC/HDL risk ratio', 'LDL/HDL Risk Ratio'] }),

  m('a1c', 'a1c', 'HbA1c', '%', 4.0, 5.6, { aliases: ['Hemoglobin A1c', 'Hemoglobin A1C', 'Hgb A1c', 'HbA1c', 'A1C', 'Glycohemoglobin', 'Glycated Hemoglobin', 'Hemoglobin Alc', 'Hemoglobin A1c (HbA1c)'] }),
  m('a1c', 'eag', 'Estimated average glucose', 'mg/dL', undefined, undefined, { unitKind: 'glucose', digits: 0, short: 'eAG', aliases: ['eAG', 'Est. Average Glucose', 'Estimated Average Glucose', 'Mean Plasma Glucose'] }),

  cbc('wbc', 'WBC', 'K/µL', 'Counts', 4.0, 10.0, { aliases: ['White Blood Cell Count', 'White Blood Cells', 'WBC Count', 'Leukocytes', 'WBC Count, Corrected', 'WBC, Corrected', 'Corrected WBC'] }),
  cbc('rbc', 'RBC', 'M/µL', 'Counts', 4.5, 5.9, { digits: 2, aliases: ['Red Blood Cell Count', 'Red Blood Cells', 'RBC Count', 'Erythrocytes'] }),
  cbc('hgb', 'Hemoglobin', 'g/dL', 'Counts', 13.5, 17.5, { aliases: ['HGB', 'Hgb', 'Hb'] }),
  cbc('hct', 'Hematocrit', '%', 'Counts', 41, 53, { aliases: ['HCT', 'Hct'] }),
  cbc('plt', 'Platelets', 'K/µL', 'Counts', 150, 400, { digits: 0, aliases: ['Platelet Count', 'PLT', 'Platelet', 'Platelets Count'] }),
  cbc('mcv', 'MCV', 'fL', 'Indices', 80, 100, { digits: 0, aliases: ['Mean Corpuscular Volume', 'Mean Cell Volume'] }),
  cbc('mch', 'MCH', 'pg', 'Indices', 27, 33, { aliases: ['Mean Corpuscular Hemoglobin', 'Mean Cell Hemoglobin'] }),
  cbc('mchc', 'MCHC', 'g/dL', 'Indices', 32, 36, { aliases: ['Mean Corpuscular Hemoglobin Concentration', 'Mean Cell Hemoglobin Concentration'] }),
  cbc('rdw', 'RDW', '%', 'Indices', 11.5, 14.5, { aliases: ['RDW-CV', 'Red Cell Distribution Width', 'RDW CV'] }),
  cbc('mpv', 'MPV', 'fL', 'Indices', 7.5, 11.5, { aliases: ['Mean Platelet Volume'] }),
  cbc('neut_pct', 'Neutrophils %', '%', 'Differential %', 40, 70, { digits: 0, aliases: ['Neutrophils', 'Neutrophil %', 'Neutrophils Relative', 'Polys', 'Segs', 'Segmented Neutrophils', 'NEUT%', '% Neutrophils', 'Neutrophils, %'] }),
  cbc('lymph_pct', 'Lymphocytes %', '%', 'Differential %', 20, 40, { digits: 0, aliases: ['Lymphocytes', 'Lymphs', 'Lymphocyte %', 'LYMPH%', '% Lymphocytes', 'Lymphocytes, %', 'Lymphs %'] }),
  cbc('mono_pct', 'Monocytes %', '%', 'Differential %', 2, 10, { digits: 0, aliases: ['Monocytes', 'Monos', 'Monocyte %', 'MONO%', '% Monocytes', 'Monocytes, %', 'Monos %'] }),
  cbc('eos_pct', 'Eosinophils %', '%', 'Differential %', undefined, 6, { digits: 0, aliases: ['Eosinophils', 'Eos', 'Eosinophil %', 'EOS%', '% Eosinophils', 'Eosinophils, %', 'Eos %'] }),
  cbc('baso_pct', 'Basophils %', '%', 'Differential %', undefined, 2, { digits: 0, aliases: ['Basophils', 'Basos', 'Basophil %', 'BASO%', '% Basophils', 'Basophils, %', 'Basos %'] }),
  cbc('ig_pct', 'Immature granulocytes %', '%', 'Differential %', undefined, 0.5, { short: 'IG %', aliases: ['Immature Granulocytes', 'Immature Grans', 'IG', 'IG%', '% Immature Granulocytes'] }),
  cbc('neut_abs', 'Neutrophils, absolute', 'K/µL', 'Differential absolute', 1.5, 7.8, { short: 'ANC', aliases: ['Neutrophils (Absolute)', 'Neutrophils Absolute', 'Absolute Neutrophils', 'Neutrophils', 'Polys (Absolute)', 'ANC', 'NEUT#', 'Abs Neutrophils', 'polys, abs. count', 'Polys', 'Segs, abs. count', 'Neutrophils, abs. count'] }),
  cbc('lymph_abs', 'Lymphocytes, absolute', 'K/µL', 'Differential absolute', 0.85, 3.9, { digits: 2, aliases: ['Lymphs (Absolute)', 'Lymphocytes Absolute', 'Absolute Lymphocytes', 'Lymphocytes', 'Lymphs', 'LYMPH#', 'Abs Lymphocytes', 'lymphs, abs. count', 'Lymphocytes, abs. count'] }),
  cbc('mono_abs', 'Monocytes, absolute', 'K/µL', 'Differential absolute', 0.2, 0.95, { digits: 2, aliases: ['Monocytes (Absolute)', 'Monocytes Absolute', 'Absolute Monocytes', 'Monocytes', 'Monos', 'MONO#', 'Abs Monocytes', 'monos, abs. count', 'Monocytes, abs. count'] }),
  cbc('eos_abs', 'Eosinophils, absolute', 'K/µL', 'Differential absolute', undefined, 0.5, { digits: 2, aliases: ['Eos (Absolute)', 'Eosinophils Absolute', 'Absolute Eosinophils', 'Eosinophils', 'Eos', 'EOS#', 'Abs Eosinophils', 'eos, abs. count', 'Eosinophils, abs. count'] }),
  cbc('baso_abs', 'Basophils, absolute', 'K/µL', 'Differential absolute', undefined, 0.2, { digits: 2, aliases: ['Baso (Absolute)', 'Basophils Absolute', 'Absolute Basophils', 'Basophils', 'Basos', 'BASO#', 'Abs Basophils', 'basos, abs. count', 'Basophils, abs. count'] }),
  cbc('ig_abs', 'Immature granulocytes, absolute', 'K/µL', 'Differential absolute', undefined, 0.1, { digits: 2, short: 'IG abs', aliases: ['Immature Grans (Abs)', 'Immature Granulocytes Absolute', 'Immature Granulocytes', 'IG', 'IG#', 'Abs Immature Granulocytes', 'immature granulocytes, abs. count'] }),
  cbc('nrbc_per100', 'NRBC', '/100 WBC', 'Other cells', undefined, 0, { aliases: ['Nucleated RBC', 'Nucleated Red Blood Cells', 'NRBC %', 'NRBC'] }),
  cbc('nrbc_abs', 'NRBC, absolute', 'K/µL', 'Other cells', undefined, 0, { digits: 2, aliases: ['Nucleated RBC Absolute', 'NRBC Absolute', 'NRBC', 'NRBC#', 'Nucleated Red Blood Cells', 'Nucleated RBC, abs. count'] }),

  m('thyroid', 'tsh', 'TSH', 'µIU/mL', 0.4, 4.0, { aliases: ['Thyroid Stimulating Hormone', 'TSH, 3rd Generation', 'Thyrotropin'] }),
  m('thyroid', 'ft3', 'Free T3', 'pg/mL', 2.3, 4.2, { aliases: ['T3, Free', 'FT3', 'Triiodothyronine, Free'] }),
  m('thyroid', 'ft4', 'Free T4', 'ng/dL', 0.8, 1.8, { digits: 2, aliases: ['T4, Free', 'FT4', 'Free Thyroxine', 'Thyroxine, Free'] }),

  m('metabolic', 'insulin', 'Fasting insulin', 'µIU/mL', 2.6, 24.9, { aliases: ['Insulin', 'Insulin, Fasting'] }),
  m('metabolic', 'homa_ir', 'HOMA-IR', '', 0, 2.0, { aliases: ['HOMA IR'] }),
  m('metabolic', 'uric', 'Uric acid', 'mg/dL', 3.4, 7.0, { aliases: ['Uric Acid', 'Uric Acid, Serum', 'Urate'] }),
  m('metabolic', 'cystatin', 'Cystatin C', 'mg/L', 0.6, 1.0, { digits: 2 }),
  m('metabolic', 'ggt', 'GGT', 'U/L', 8, 61, { digits: 0, aliases: ['Gamma-Glutamyl Transferase', 'Gamma GT', 'GGTP'] }),
  m('metabolic', 'hscrp', 'hs-CRP', 'mg/L', 0, 3.0, { aliases: ['C-Reactive Protein, Cardiac', 'High Sensitivity CRP', 'hsCRP', 'CRP, High Sensitivity'] }),
  m('metabolic', 'apob', 'ApoB', 'mg/dL', 0, 90, { digits: 0, aliases: ['Apolipoprotein B', 'Apo B'] }),
  m('metabolic', 'lpa', 'Lp(a)', 'nmol/L', 0, 75, { digits: 0, aliases: ['Lipoprotein (a)', 'Lipoprotein(a)', 'LPA'] }),

  m('vitamins', 'vitd', '25-OH Vitamin D', 'ng/mL', 30, 100, { digits: 0, short: 'Vit D', aliases: ['Vitamin D, 25-Hydroxy', 'Vitamin D 25-OH', '25-Hydroxyvitamin D', '25-OH Vitamin D', '25OH Vitamin D', 'Vitamin D', 'Vit D 25-OH', 'Vitamin D, 25-OH, Total', '250H, vitamin D', '25-Hydroxy Vitamin D', 'Vitamin D, 25-Hydroxy, Total', 'Vitamin D 25 Hydroxy'] }),
  m('vitamins', 'ferritin', 'Ferritin', 'ng/mL', 30, 400, { digits: 0, aliases: ['Ferritin, Serum'] }),
  m('vitamins', 'iron', 'Iron', 'µg/dL', 60, 170, { digits: 0, aliases: ['Iron, Total', 'Iron, Serum', 'Fe'] }),
  m('vitamins', 'tibc', 'TIBC', 'µg/dL', 250, 450, { digits: 0, aliases: ['Iron Binding Capacity', 'Total Iron Binding Capacity'] }),
  m('vitamins', 'b12', 'Vitamin B12', 'pg/mL', 200, 900, { digits: 0, aliases: ['B12', 'Cobalamin', 'Vitamin B-12'] }),
  m('vitamins', 'folate', 'Folate', 'ng/mL', 3, 20, { aliases: ['Folic Acid', 'Folate, Serum'] }),

  m('hormones', 'total_t', 'Total testosterone', 'ng/dL', 300, 1000, { digits: 0, aliases: ['Testosterone, Total', 'Testosterone', 'Testosterone, Serum'] }),
  m('hormones', 'free_t', 'Free testosterone', 'pg/mL', 50, 210, { digits: 0, aliases: ['Testosterone, Free', 'Free Testosterone (Direct)'] }),
  m('hormones', 'shbg', 'SHBG', 'nmol/L', 10, 57, { digits: 0, aliases: ['Sex Hormone Binding Globulin', 'Sex Hormone Binding Glob'] }),
  m('hormones', 'e2', 'Estradiol', 'pg/mL', 10, 40, { digits: 0, aliases: ['E2', 'Estradiol, Sensitive'] }),
  m('hormones', 'lh', 'LH', 'mIU/mL', 1.7, 8.6, { aliases: ['Luteinizing Hormone'] }),
  m('hormones', 'fsh', 'FSH', 'mIU/mL', 1.5, 12.4, { aliases: ['Follicle Stimulating Hormone'] }),
  m('hormones', 'cortisol', 'Cortisol (AM)', 'µg/dL', 6.2, 19.4, { aliases: ['Cortisol', 'Cortisol, AM', 'Cortisol, Total'] }),
];

/** Group order for panels that use subheadings. */
export const GROUP_ORDER: MarkerGroup[] = ['Counts', 'Indices', 'Differential %', 'Differential absolute', 'Other cells'];

export function panelByID(id: PanelID): PanelDef {
  return PANELS.find((p) => p.id === id) ?? PANELS[0];
}

export interface DoctorTopic {
  id: string;
  title: string;
  body: string;
}

export interface DoctorCategory {
  id: string;
  title: string;
  icon: string;
  items: DoctorTopic[];
}

export const DOCTOR_TOPICS: DoctorCategory[] = [
  {
    id: 'glycemic',
    title: 'Metabolic & glycemic',
    icon: 'chart-bell-curve',
    items: [
      { id: 'dt-a1c', title: 'HbA1c trend', body: 'A three-month average of blood sugar. Useful to compare against your fasting glucose and meal timing.' },
      { id: 'dt-insulin', title: 'Fasting insulin & HOMA-IR', body: 'Insulin can rise years before glucose does. Ask whether pairing it with fasting glucose makes sense for you.' },
      { id: 'dt-cgm', title: 'Continuous glucose monitor trial', body: 'Two weeks of CGM data can show how specific meals and shift timing affect your sugar.' },
    ],
  },
  {
    id: 'cardio',
    title: 'Lipid & cardiovascular',
    icon: 'heart-pulse',
    items: [
      { id: 'dt-apob', title: 'ApoB', body: 'Counts the particles that carry cholesterol. Some clinicians find it more informative than LDL alone.' },
      { id: 'dt-lpa', title: 'Lp(a), once in a lifetime', body: 'Mostly genetic. A single test tells you whether it is part of your picture.' },
      { id: 'dt-cac', title: 'Coronary calcium score', body: 'A quick CT scan that shows calcified plaque. Ask whether your age and history make it worthwhile.' },
      { id: 'dt-bp', title: 'Home blood-pressure log review', body: 'Bring a week of morning and evening readings rather than a single clinic number.' },
    ],
  },
  {
    id: 'sleep',
    title: 'Sleep & airway',
    icon: 'weather-night',
    items: [
      { id: 'dt-titration', title: 'PAP pressure titration', body: 'If AHI or leak stays high, ask whether your pressure range or mask type should change.' },
      { id: 'dt-central', title: 'Central apnea events', body: 'Central events behave differently from obstructive ones. Mention any rise in the central index.' },
      { id: 'dt-oximetry', title: 'Overnight oximetry', body: 'SpO₂ nadir and time below 90% add context to your AHI.' },
    ],
  },
  {
    id: 'kidney',
    title: 'Kidney, liver & electrolytes',
    icon: 'water',
    items: [
      { id: 'dt-cystatin', title: 'Cystatin C with eGFR', body: 'Muscle mass affects creatinine. Cystatin C gives a second look at kidney filtration.' },
      { id: 'dt-uacr', title: 'Urine albumin-to-creatinine', body: 'An early marker of kidney stress, often paired with blood-pressure medication.' },
      { id: 'dt-liver', title: 'Liver enzymes & GGT', body: 'ALT, AST and GGT together help separate fatty-liver patterns from other causes.' },
    ],
  },
  {
    id: 'hormones',
    title: 'Thyroid & hormones',
    icon: 'molecule',
    items: [
      { id: 'dt-thyroid', title: 'Full thyroid panel', body: 'TSH plus free T3 and free T4 gives a fuller picture when fatigue persists.' },
      { id: 'dt-testosterone', title: 'Morning testosterone & SHBG', body: 'Levels vary through the day. Morning draws on two separate days are the usual comparison.' },
      { id: 'dt-cortisol', title: 'AM cortisol', body: 'Worth asking about with night-shift schedules and poor sleep.' },
    ],
  },
  {
    id: 'micros',
    title: 'Micronutrients & inflammation',
    icon: 'leaf',
    items: [
      { id: 'dt-vitd', title: 'Repeat vitamin D', body: 'Recheck 8–12 weeks after changing your dose to see where you land.' },
      { id: 'dt-iron', title: 'Iron studies', body: 'Ferritin, iron and TIBC together explain more than any one alone.' },
      { id: 'dt-crp', title: 'hs-CRP', body: 'A general inflammation signal. Illness or hard training can raise it temporarily.' },
      { id: 'dt-b12', title: 'B12 and folate', body: 'Some medications lower B12 over time. Ask whether yours is one of them.' },
    ],
  },
];
