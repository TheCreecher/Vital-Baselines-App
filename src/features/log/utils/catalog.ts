import type { FieldDef, SectionDef, Tier } from '@/features/log/types/log';

type Opt = Partial<FieldDef>;

const n = (key: string, label: string, tier: Tier, o: Opt = {}): FieldDef => ({ key, label, type: 'number', tier, ...o });
const t = (key: string, label: string, tier: Tier, o: Opt = {}): FieldDef => ({ key, label, type: 'text', tier, ...o });
const r = (key: string, label: string, tier: Tier, o: Opt = {}): FieldDef => ({ key, label, type: 'rating', tier, ...o });
const len = (key: string, label: string, tier: Tier, group: string): FieldDef => n(key, label, tier, { unitKind: 'length', group });
const pair = (key: string, label: string, tier: Tier, group: string): FieldDef[] => [
  { key: `${key}_l`, label: `${label} · L`, type: 'number', tier, unitKind: 'length', group, pair: key, side: 'L' },
  { key: `${key}_r`, label: `${label} · R`, type: 'number', tier, unitKind: 'length', group, pair: key, side: 'R' },
];

export const BODY_GROUPS = ['Head & neck', 'Torso & chest', 'Hips & pelvis', 'Arms & hands', 'Legs & feet', 'Posture & stiffness', 'Custom'] as const;

const HN = 'Head & neck';
const TC = 'Torso & chest';
const HP = 'Hips & pelvis';
const AH = 'Arms & hands';
const LF = 'Legs & feet';
const PS = 'Posture & stiffness';

export const SECTIONS: SectionDef[] = [
  {
    id: 'vitals',
    title: 'Core vitals',
    icon: 'heart-pulse',
    tint: 'violet',
    summary: [
      { label: 'Weight', icon: 'scale-bathroom', key: 'weight' },
      { label: 'Body fat', icon: 'percent-outline', key: 'body_fat' },
      { label: 'Resting HR', icon: 'heart', key: 'rhr' },
      { label: 'Blood pressure', icon: 'water-outline', key: 'bp' },
    ],
    fields: [
      n('weight', 'Weight', 'core', { unitKind: 'weight' }),
      n('body_fat', 'Body fat', 'core', { unit: '%' }),
      n('skeletal_muscle', 'Skeletal muscle', 'core', { unit: '%' }),
      n('body_water', 'Total body water', 'core', { unit: '%' }),
      n('rhr', 'Resting heart rate', 'core', { unit: 'bpm', digits: 0 }),
      n('bp_sys', 'Systolic', 'core', { unit: 'mmHg', digits: 0 }),
      n('bp_dia', 'Diastolic', 'core', { unit: 'mmHg', digits: 0 }),
      n('visceral_fat', 'Visceral fat rating', 'expanded', { digits: 0 }),
      n('bmr', 'Basal metabolic rate', 'expanded', { unit: 'kcal', digits: 0 }),
      t('trunk_notes', 'Trunk composition notes', 'expanded', { placeholder: 'Scale or DEXA notes' }),
    ],
  },
  {
    id: 'apnea',
    title: 'Sleep apnea & PAP',
    icon: 'weather-night',
    tint: 'indigo',
    summary: [
      { label: 'AHI', icon: 'weather-windy', key: 'ahi' },
      { label: 'Pressure range', icon: 'pulse', key: 'pressure_range' },
      { label: 'Usage', icon: 'clock-outline', key: 'pap_usage' },
    ],
    fields: [
      {
        key: 'pap_report',
        label: 'Report covers',
        type: 'select',
        tier: 'core',
        options: ['One night', '30-day report', '90-day report', '365-day report'],
      },
      n('ahi', 'Overall AHI', 'core', { unit: 'events/hr' }),
      n('ahi_events', 'Apnea + hypopnea events', 'core', { digits: 0 }),
      n('awakenings', 'Nighttime awakenings', 'core', { digits: 0 }),
      n('pressure_min', 'Set pressure / APAP min', 'core', { unit: 'cmH₂O' }),
      n('pressure_max', 'APAP max', 'core', { unit: 'cmH₂O' }),
      n('pressure_wake', 'Avg pressure at wake-up', 'core', { unit: 'cmH₂O' }),
      n('pressure_p95', 'Peak / 95th pressure', 'core', { unit: 'cmH₂O' }),
      n('pap_usage', 'PAP usage', 'core', { unit: 'h' }),
      n('oai', 'Obstructive apnea index', 'expanded', { unit: '/hr' }),
      n('oa_count', 'Obstructive apneas', 'expanded', { digits: 0 }),
      n('cai', 'Central apnea index', 'expanded', { unit: '/hr' }),
      n('ca_count', 'Central apneas', 'expanded', { digits: 0 }),
      n('mai', 'Mixed apnea index', 'expanded', { unit: '/hr' }),
      n('ma_count', 'Mixed apneas', 'expanded', { digits: 0 }),
      n('hi', 'Hypopnea index', 'expanded', { unit: '/hr' }),
      n('h_count', 'Hypopneas', 'expanded', { digits: 0 }),
      n('rera', 'RERA / flow limitation', 'expanded', { digits: 0 }),
      n('leak_avg', 'Mask leak avg', 'expanded', { unit: 'L/min' }),
      n('leak_p95', 'Mask leak 95th', 'expanded', { unit: 'L/min' }),
      n('leak_max', 'Mask leak max', 'expanded', { unit: 'L/min' }),
      r('mask_seal', 'Mask seal / fit', 'expanded'),
      t('ramp_epr', 'Ramp / EPR / relief', 'expanded', { placeholder: 'Ramp auto · EPR 2' }),
      n('spo2_avg', 'SpO₂ average', 'expanded', { unit: '%' }),
      n('spo2_min', 'SpO₂ nadir', 'expanded', { unit: '%' }),
      n('spo2_below90', 'Time below 90%', 'expanded', { unit: 'min' }),
    ],
  },
  {
    id: 'hydration',
    title: 'Hydration & electrolytes',
    icon: 'water',
    tint: 'mint',
    summary: [
      { label: 'Fluids', icon: 'cup-outline', key: 'fluids_total' },
      { label: 'Sodium', icon: 'shaker-outline', key: 'sodium' },
      { label: 'Potassium', icon: 'leaf', key: 'potassium' },
      { label: 'Magnesium', icon: 'pill', key: 'magnesium' },
    ],
    fields: [
      n('fluid_water', 'Water', 'core', { unitKind: 'fluid' }),
      n('fluid_zero', 'Zero-sugar / electrolyte', 'core', { unitKind: 'fluid' }),
      n('fluid_coffee', 'Coffee / tea', 'core', { unitKind: 'fluid' }),
      n('sodium', 'Sodium', 'core', { unit: 'mg', digits: 0 }),
      n('potassium', 'Potassium', 'core', { unit: 'mg', digits: 0 }),
      n('magnesium', 'Magnesium', 'core', { unit: 'mg', digits: 0 }),
      n('calcium', 'Calcium', 'core', { unit: 'mg', digits: 0 }),
      n('urine_color', 'Urine color (1 pale – 8 dark)', 'expanded', { digits: 0 }),
      t('hydration_notes', 'Hydration notes', 'expanded', { placeholder: 'Cramps, thirst, sweat loss' }),
    ],
  },
  {
    id: 'energy',
    title: 'Energy & symptoms',
    icon: 'lightning-bolt',
    tint: 'violet',
    summary: [
      { label: 'Energy', icon: 'battery-medium', key: 'energy' },
      { label: 'Mood', icon: 'emoticon-happy-outline', key: 'mood' },
      { label: 'Pain', icon: 'human', key: 'soreness' },
      { label: 'Stress', icon: 'flower-outline', key: 'stress' },
    ],
    fields: [
      r('energy', 'Energy', 'core'),
      r('mood', 'Mood', 'core'),
      r('soreness', 'Pain / soreness', 'core'),
      r('stress', 'Stress', 'core'),
      r('clarity', 'Mental clarity', 'core'),
      r('gi', 'GI / digestion comfort', 'core'),
      t('symptom_notes', 'Symptom notes', 'expanded', { placeholder: 'Anything worth remembering' }),
    ],
  },
  {
    id: 'body',
    title: 'Body & tailor measurements',
    icon: 'tape-measure',
    tint: 'mint',
    subtitle: 'Chest · Waist · Hips · Arm · Thigh · Neck',
    fields: [
      len('mid_chest', 'Mid-chest (nipple line)', 'core', TC),
      len('natural_waist', 'Natural waist', 'core', TC),
      len('full_hip', 'Full hipline', 'core', HP),
      ...pair('bicep_flexed', 'Bicep (flexed)', 'core', AH),
      ...pair('upper_thigh', 'Upper thigh (widest)', 'core', LF),
      ...pair('calf', 'Calf (thickest)', 'core', LF),
      len('lower_neck', 'Lower neck', 'core', HN),

      len('upper_forehead', 'Upper forehead', 'expanded', HN),
      len('head_circ', 'Head circumference', 'expanded', HN),
      len('chin_crown_loop', 'Under-chin to crown loop', 'expanded', HN),
      n('pd_total', 'Pupillary distance (PD)', 'expanded', { unit: 'mm', group: HN }),
      n('pd_left', 'Monocular PD · L', 'expanded', { unit: 'mm', group: HN }),
      n('pd_right', 'Monocular PD · R', 'expanded', { unit: 'mm', group: HN }),
      len('upper_neck', 'Upper neck', 'expanded', HN),

      len('shoulder_width', 'Shoulder to shoulder', 'expanded', TC),
      len('high_chest', 'High chest (under armpits)', 'expanded', TC),
      len('under_bust', 'Under-bust / sternum base', 'expanded', TC),
      len('bust', 'Bust circumference', 'expanded', TC),
      len('upper_abdomen', 'Upper abdomen', 'expanded', TC),
      len('mid_abdomen', 'Middle abdomen', 'expanded', TC),
      len('lower_abdomen', 'Lower abdomen', 'expanded', TC),
      len('torso_length', 'Torso length', 'expanded', TC),

      len('high_hip', 'High hip', 'expanded', HP),
      len('hip_crease', 'Hip joint / crease line', 'expanded', HP),
      t('hip_notes', 'Seated / crease notes', 'expanded', { group: HP }),

      ...pair('bicep_relaxed', 'Bicep (relaxed)', 'expanded', AH),
      ...pair('elbow', 'Elbow', 'expanded', AH),
      ...pair('upper_forearm', 'Upper forearm', 'expanded', AH),
      ...pair('mid_forearm', 'Mid-forearm', 'expanded', AH),
      ...pair('wrist', 'Wrist', 'expanded', AH),
      ...pair('hand_circ', 'Hand circumference', 'expanded', AH),
      ...pair('hand_length', 'Hand length', 'expanded', AH),
      ...pair('sleeve', 'Sleeve length', 'expanded', AH),
      t('finger_notes', 'Finger circumferences / lengths', 'expanded', { group: AH, placeholder: 'R ring 2.68 in · L index 2.5 in' }),

      ...pair('mid_thigh', 'Mid-thigh', 'expanded', LF),
      ...pair('knee', 'Knee', 'expanded', LF),
      ...pair('below_knee', 'Below knee', 'expanded', LF),
      ...pair('shin', 'Shin', 'expanded', LF),
      ...pair('ankle', 'Ankle', 'expanded', LF),
      len('inseam', 'Inseam', 'expanded', LF),
      len('outseam', 'Outseam', 'expanded', LF),
      ...pair('foot_length', 'Foot length', 'expanded', LF),
      ...pair('foot_ball', 'Foot width / girth (ball)', 'expanded', LF),
      ...pair('foot_arch', 'Foot width / girth (arch)', 'expanded', LF),

      t('stiff_neck', 'Neck', 'expanded', { group: PS, placeholder: 'Stiffness or posture notes' }),
      t('stiff_shoulders', 'Shoulders', 'expanded', { group: PS }),
      t('stiff_upper_back', 'Upper back', 'expanded', { group: PS }),
      t('stiff_lower_back', 'Lower back', 'expanded', { group: PS }),
      t('stiff_hips', 'Hips', 'expanded', { group: PS }),
      t('stiff_knees', 'Knees', 'expanded', { group: PS }),
      t('stiff_ankles', 'Ankles', 'expanded', { group: PS }),
    ],
  },
  {
    id: 'vision',
    title: 'Eyeglass & contact Rx',
    icon: 'glasses',
    tint: 'violet',
    subtitle: 'SPH · CYL · AXIS · ADD · PRISM · BC · DIA · PD',
    fields: [
      { key: 'exam_date', label: 'Exam date', type: 'date', tier: 'core', group: 'Exam' },
      { key: 'exam_kind', label: 'Exam type', type: 'select', tier: 'core', group: 'Exam', options: ['Annual exam', 'Contact fitting', 'Follow-up', 'Urgent visit'] },
      t('va_od_cc', 'Acuity OD (right) corrected', 'core', { group: 'Visual acuity', placeholder: '20/20' }),
      t('va_os_cc', 'Acuity OS (left) corrected', 'core', { group: 'Visual acuity', placeholder: '20/20' }),
      t('va_ou_cc', 'Acuity OU (both) corrected', 'expanded', { group: 'Visual acuity', placeholder: '20/15' }),
      t('va_od_sc', 'Acuity OD uncorrected', 'expanded', { group: 'Visual acuity', placeholder: '20/40' }),
      t('va_os_sc', 'Acuity OS uncorrected', 'expanded', { group: 'Visual acuity', placeholder: '20/40' }),
      t('va_ou_sc', 'Acuity OU uncorrected', 'expanded', { group: 'Visual acuity', placeholder: '20/30' }),
      n('iop_od', 'Eye pressure OD', 'core', { unit: 'mmHg', group: 'Eye pressure' }),
      n('iop_os', 'Eye pressure OS', 'core', { unit: 'mmHg', group: 'Eye pressure' }),
      ...(['OD', 'OS'] as const).flatMap((eye) =>
        (['Glasses', 'Contacts'] as const).flatMap((kind) => {
          const p = `${kind === 'Glasses' ? 'gl' : 'cl'}_${eye.toLowerCase()}`;
          const group = `${kind} Rx`;
          const base: FieldDef[] = [
            t(`${p}_sph`, `${eye} SPH`, kind === 'Glasses' ? 'core' : 'expanded', { group, signed: true, placeholder: '-1.25' }),
            t(`${p}_cyl`, `${eye} CYL`, kind === 'Glasses' ? 'core' : 'expanded', { group, signed: true, placeholder: '-0.50' }),
            t(`${p}_axis`, `${eye} AXIS`, 'expanded', { group, placeholder: '1–180' }),
            t(`${p}_add`, `${eye} ADD`, 'expanded', { group, signed: true, placeholder: '+1.00' }),
          ];
          if (kind === 'Glasses') {
            return [...base, t(`${p}_prism`, `${eye} PRISM / BASE`, 'expanded', { group, placeholder: '0.5 BU' })];
          }
          return [
            ...base,
            t(`${p}_bc`, `${eye} Base curve (BC)`, 'expanded', { group, placeholder: '8.6' }),
            t(`${p}_dia`, `${eye} Diameter (DIA)`, 'expanded', { group, placeholder: '14.2' }),
          ];
        }),
      ),
      n('rx_pd', 'Rx PD', 'core', { unit: 'mm', group: 'Glasses Rx' }),
      t('lens_material', 'Lens material / modality', 'expanded', { group: 'Lenses', placeholder: 'Polycarbonate · daily disposable' }),
      t('wear_schedule', 'Wear schedule', 'expanded', { group: 'Lenses', placeholder: '14 h/day' }),
      t('exam_notes', 'Exam notes', 'expanded', { group: 'Exam', placeholder: 'Dilated · retina clear' }),
    ],
  },
  {
    id: 'eyes',
    title: 'Vision comfort',
    icon: 'eye',
    tint: 'indigo',
    subtitle: 'Strain · Dryness · Glare · Clarity — not your Rx',
    fields: [
      {
        key: 'eye_time',
        label: 'Time of day',
        type: 'select',
        tier: 'core',
        options: ['Morning', 'Midday', 'Evening', 'Night drive'],
      },
      r('eye_strain', 'Eye strain', 'core'),
      r('eye_dryness', 'Dryness', 'core'),
      r('eye_glare', 'Glare / halos', 'core'),
      r('eye_clarity', 'Clarity (5 = sharp)', 'core'),
      n('screen_time', 'Screen time', 'expanded', { unit: 'h' }),
      r('eye_floaters', 'Floaters', 'expanded'),
      t('eye_notes', 'Clarity notes', 'expanded', { placeholder: 'Blurry after 10 h on the road' }),
    ],
  },
  {
    id: 'training',
    title: 'Training',
    icon: 'dumbbell',
    tint: 'mint',
    subtitle: 'Workouts · Steps · Activity',
    fields: [
      {
        key: 'session_type',
        label: 'Session type',
        type: 'select',
        tier: 'core',
        options: ['Strength', 'Boxing / conditioning', 'Cardio', 'Mobility / stretching', 'Shift exertion'],
      },
      n('train_minutes', 'Duration', 'core', { unit: 'min', digits: 0 }),
      n('train_hr_avg', 'Average HR', 'core', { unit: 'bpm', digits: 0 }),
      n('train_hr_max', 'Max HR', 'core', { unit: 'bpm', digits: 0 }),
      n('rpe', 'Session RPE (1–10)', 'core', { digits: 0 }),
      n('steps', 'Steps', 'core', { digits: 0 }),
      n('hrv', 'HRV', 'expanded', { unit: 'ms', digits: 0 }),
      n('vo2max', 'VO₂ max estimate', 'expanded', { unit: 'ml/kg/min' }),
      t('orthostatic', 'Resting / orthostatic HR notes', 'expanded', { placeholder: 'Lying 64 → standing 82' }),
    ],
  },
];

export const ALL_FIELDS: FieldDef[] = SECTIONS.flatMap((s) => s.fields);

export function fieldByKey(key: string): FieldDef | undefined {
  return ALL_FIELDS.find((f) => f.key === key);
}

export const CADENCE_SECTIONS: Record<'daily' | 'periodic' | 'exams', SectionDef['id'][]> = {
  daily: ['vitals', 'hydration', 'energy', 'eyes', 'training'],
  periodic: ['body', 'apnea'],
  exams: ['vision'],
};

export const sectionByID = (id: SectionDef['id']) => SECTIONS.find((x) => x.id === id);

export const BODY_KEYS = new Set(SECTIONS.find((x) => x.id === 'body')?.fields.map((f) => f.key) ?? []);

export const QUICK_TAGS = ['tired', 'stiff neck', 'low motivation', 'good appetite', 'bloating', 'reflux', 'headache', 'cramps'];
