import type { MarkerDef, PanelDef, PanelID } from '@/features/labs/types/labs';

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

const m = (panelID: PanelID, key: string, label: string, unit: string, low?: number, high?: number, o: Partial<MarkerDef> = {}): MarkerDef => ({
  panelID,
  key,
  label,
  unit,
  low,
  high,
  ...o,
});

export const MARKERS: MarkerDef[] = [
  m('cmp', 'glucose', 'Glucose', 'mg/dL', 70, 99, { unitKind: 'glucose', digits: 0 }),
  m('cmp', 'bun', 'BUN', 'mg/dL', 7, 20, { digits: 0 }),
  m('cmp', 'creatinine', 'Creatinine', 'mg/dL', 0.74, 1.35, { digits: 2 }),
  m('cmp', 'egfr', 'eGFR', 'mL/min/1.73m²', 60, undefined, { digits: 0 }),
  m('cmp', 'sodium', 'Sodium', 'mmol/L', 135, 145, { digits: 0 }),
  m('cmp', 'potassium', 'Potassium', 'mmol/L', 3.5, 5.1),
  m('cmp', 'chloride', 'Chloride', 'mmol/L', 98, 107, { digits: 0 }),
  m('cmp', 'co2', 'CO₂', 'mmol/L', 22, 29, { digits: 0 }),
  m('cmp', 'calcium', 'Calcium', 'mg/dL', 8.6, 10.3),
  m('cmp', 'protein', 'Total protein', 'g/dL', 6.0, 8.3),
  m('cmp', 'albumin', 'Albumin', 'g/dL', 3.5, 5.0),
  m('cmp', 'bilirubin', 'Bilirubin', 'mg/dL', 0.1, 1.2),
  m('cmp', 'alp', 'ALP', 'U/L', 44, 147, { digits: 0 }),
  m('cmp', 'ast', 'AST', 'U/L', 10, 40, { digits: 0 }),
  m('cmp', 'alt', 'ALT', 'U/L', 10, 40, { digits: 0 }),

  m('lipid', 'total_chol', 'Total cholesterol', 'mg/dL', 0, 200, { unitKind: 'cholesterol', digits: 0 }),
  m('lipid', 'ldl', 'LDL-C', 'mg/dL', 0, 130, { unitKind: 'cholesterol', digits: 0 }),
  m('lipid', 'hdl', 'HDL-C', 'mg/dL', 40, undefined, { unitKind: 'cholesterol', digits: 0 }),
  m('lipid', 'trig', 'Triglycerides', 'mg/dL', 0, 150, { unitKind: 'triglycerides', digits: 0 }),
  m('lipid', 'vldl', 'VLDL', 'mg/dL', 5, 40, { unitKind: 'cholesterol', digits: 0 }),

  m('a1c', 'a1c', 'HbA1c', '%', 4.0, 5.6),

  m('cbc', 'wbc', 'WBC', 'K/µL', 4.0, 10.0),
  m('cbc', 'rbc', 'RBC', 'M/µL', 4.5, 5.9, { digits: 2 }),
  m('cbc', 'hgb', 'Hemoglobin', 'g/dL', 13.5, 17.5),
  m('cbc', 'hct', 'Hematocrit', '%', 41, 53),
  m('cbc', 'plt', 'Platelets', 'K/µL', 150, 400, { digits: 0 }),

  m('thyroid', 'tsh', 'TSH', 'µIU/mL', 0.4, 4.0),
  m('thyroid', 'ft3', 'Free T3', 'pg/mL', 2.3, 4.2),
  m('thyroid', 'ft4', 'Free T4', 'ng/dL', 0.8, 1.8, { digits: 2 }),

  m('metabolic', 'insulin', 'Fasting insulin', 'µIU/mL', 2.6, 24.9),
  m('metabolic', 'homa_ir', 'HOMA-IR', '', 0, 2.0),
  m('metabolic', 'uric', 'Uric acid', 'mg/dL', 3.4, 7.0),
  m('metabolic', 'cystatin', 'Cystatin C', 'mg/L', 0.6, 1.0, { digits: 2 }),
  m('metabolic', 'ggt', 'GGT', 'U/L', 8, 61, { digits: 0 }),
  m('metabolic', 'hscrp', 'hs-CRP', 'mg/L', 0, 3.0),
  m('metabolic', 'apob', 'ApoB', 'mg/dL', 0, 90, { digits: 0 }),
  m('metabolic', 'lpa', 'Lp(a)', 'nmol/L', 0, 75, { digits: 0 }),

  m('vitamins', 'vitd', '25-OH Vitamin D', 'ng/mL', 30, 100, { digits: 0, short: 'Vit D' }),
  m('vitamins', 'ferritin', 'Ferritin', 'ng/mL', 30, 400, { digits: 0 }),
  m('vitamins', 'iron', 'Iron', 'µg/dL', 60, 170, { digits: 0 }),
  m('vitamins', 'tibc', 'TIBC', 'µg/dL', 250, 450, { digits: 0 }),
  m('vitamins', 'b12', 'Vitamin B12', 'pg/mL', 200, 900, { digits: 0 }),
  m('vitamins', 'folate', 'Folate', 'ng/mL', 3, 20),

  m('hormones', 'total_t', 'Total testosterone', 'ng/dL', 300, 1000, { digits: 0 }),
  m('hormones', 'free_t', 'Free testosterone', 'pg/mL', 50, 210, { digits: 0 }),
  m('hormones', 'shbg', 'SHBG', 'nmol/L', 10, 57, { digits: 0 }),
  m('hormones', 'e2', 'Estradiol', 'pg/mL', 10, 40, { digits: 0 }),
  m('hormones', 'lh', 'LH', 'mIU/mL', 1.7, 8.6),
  m('hormones', 'fsh', 'FSH', 'mIU/mL', 1.5, 12.4),
  m('hormones', 'cortisol', 'Cortisol (AM)', 'µg/dL', 6.2, 19.4),
];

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
