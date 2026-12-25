import type { QuickFormID } from '@/features/log/utils/quick-forms';
import type { FieldDef, SectionDef, Tier } from '@/features/log/types/log';

type Opt = Partial<FieldDef>;

const n = (key: string, label: string, tier: Tier, o: Opt = {}): FieldDef => ({ key, label, type: 'number', tier, ...o });
const t = (key: string, label: string, tier: Tier, o: Opt = {}): FieldDef => ({ key, label, type: 'text', tier, ...o });
const r = (key: string, label: string, tier: Tier, o: Opt = {}): FieldDef => ({ key, label, type: 'rating', tier, ...o });
const yn = (key: string, label: string, tier: Tier, o: Opt = {}): FieldDef => ({ key, label, type: 'toggle', tier, ...o });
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
      n('skeletal_muscle', 'Skeletal muscle', 'expanded', { unit: '%' }),
      n('body_water', 'Total body water', 'expanded', { unit: '%' }),
      n('rhr', 'Resting heart rate', 'core', { unit: 'bpm', digits: 0, combine: 'average' }),
      n('bp_sys', 'Systolic', 'core', { unit: 'mmHg', digits: 0, combine: 'average' }),
      n('bp_dia', 'Diastolic', 'core', { unit: 'mmHg', digits: 0, combine: 'average' }),
      n('vitals_waist', 'Waist', 'core', { unitKind: 'length' }),
      n('vitals_hips', 'Hips', 'core', { unitKind: 'length' }),
      n('vitals_chest', 'Chest', 'core', { unitKind: 'length' }),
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
      n('fluid_total', 'Total fluid', 'core', { unitKind: 'fluid', combine: 'sum' }),
      n('fluid_water', 'Water', 'expanded', { unitKind: 'fluid', combine: 'sum' }),
      n('fluid_zero', 'Zero-sugar / electrolyte', 'expanded', { unitKind: 'fluid', combine: 'sum' }),
      n('fluid_coffee', 'Coffee / tea', 'expanded', { unitKind: 'fluid', combine: 'sum' }),
      n('sodium', 'Sodium', 'core', { unit: 'mg', digits: 0, combine: 'sum' }),
      n('potassium', 'Potassium', 'core', { unit: 'mg', digits: 0, combine: 'sum' }),
      n('magnesium', 'Magnesium', 'core', { unit: 'mg', digits: 0, combine: 'sum' }),
      n('calcium', 'Calcium', 'expanded', { unit: 'mg', digits: 0, combine: 'sum' }),
      n('urine_color', 'Urine color (1 pale – 8 dark)', 'expanded', { digits: 0 }),
      t('hydration_notes', 'Hydration notes', 'expanded', { placeholder: 'Cramps, thirst, sweat loss' }),
    ],
  },
  {
    id: 'energy',
    title: 'Energy & mood',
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
      r('clarity', 'Mental clarity', 'core'),
      r('soreness', 'Soreness', 'core'),
      r('mood', 'Mood', 'core'),
      r('stress', 'Stress', 'core'),
      r('gi', 'GI / digestion comfort', 'expanded'),
      t('symptom_notes', 'Symptom notes', 'expanded', { placeholder: 'Anything worth remembering' }),
    ],
  },
  {
    id: 'mind',
    title: 'Mental health & behavior',
    icon: 'head-heart-outline',
    tint: 'violet',
    subtitle: '1 low · 5 high · your own ratings',
    summary: [
      { label: 'Mood', icon: 'emoticon-outline', key: 'mh_mood' },
      { label: 'Anxiety', icon: 'waves', key: 'mh_anxiety' },
      { label: 'Focus', icon: 'target', key: 'mh_focus' },
      { label: 'Motivation', icon: 'rocket-launch-outline', key: 'mh_motivation' },
    ],
    fields: [
      r('mh_mood', 'Mood', 'core'),
      r('mh_anxiety', 'Anxiety', 'core'),
      r('mh_irritability', 'Irritability', 'core'),
      r('mh_focus', 'Focus', 'core'),
      r('mh_motivation', 'Motivation', 'core'),
      r('mh_sleep_quality', 'Sleep quality', 'expanded'),
      r('mh_urges', 'Urges or cravings', 'expanded'),
      r('mh_social', 'Social energy', 'expanded'),
      yn('mh_episode', 'Panic or episode', 'expanded'),
      t('mh_notes', 'Mood & behavior notes', 'expanded', { placeholder: 'Triggers, what helped, how the day went' }),
    ],
  },
  {
    id: 'body',
    title: 'Body & tailor measurements',
    icon: 'tape-measure',
    tint: 'mint',
    subtitle: 'Neck to ankle · left and right sides',
    fields: [
      {
        key: 'measure_method',
        label: 'Method / position',
        type: 'select',
        tier: 'core',
        group: HN,
        options: ['Standing relaxed', 'Standing flexed', 'Seated', 'Morning fasted', 'Post-workout'],
      },
      len('lower_neck', 'Neck', 'core', HN),
      len('shoulder_width', 'Shoulder width', 'core', TC),
      len('high_chest', 'High chest (under armpits)', 'core', TC),
      len('mid_chest', 'Mid-chest (nipple line)', 'core', TC),
      len('natural_waist', 'Natural waist', 'core', TC),
      len('upper_abdomen', 'Upper abdomen', 'core', TC),
      len('mid_abdomen', 'Middle abdomen', 'core', TC),
      len('lower_abdomen', 'Lower abdomen', 'core', TC),
      len('torso_length', 'Torso length', 'core', TC),
      len('full_hip', 'Hip (fullest)', 'core', HP),
      ...pair('bicep_relaxed', 'Bicep (relaxed)', 'core', AH),
      ...pair('bicep_flexed', 'Bicep (flexed)', 'core', AH),
      ...pair('mid_forearm', 'Forearm', 'core', AH),
      ...pair('wrist', 'Wrist', 'core', AH),
      ...pair('upper_thigh', 'Thigh (widest)', 'core', LF),
      ...pair('mid_thigh', 'Mid-thigh', 'core', LF),
      ...pair('knee', 'Knee', 'core', LF),
      ...pair('calf', 'Calf (thickest)', 'core', LF),
      ...pair('ankle', 'Ankle', 'core', LF),
      len('inseam', 'Inseam', 'core', LF),
      len('outseam', 'Outseam', 'core', LF),

      len('upper_forehead', 'Upper forehead', 'expanded', HN),
      len('head_circ', 'Head circumference', 'expanded', HN),
      len('chin_crown_loop', 'Under-chin to crown loop', 'expanded', HN),
      len('upper_neck', 'Upper neck', 'expanded', HN),

      len('under_bust', 'Under-bust / sternum base', 'expanded', TC),
      len('bust', 'Bust circumference', 'expanded', TC),

      len('high_hip', 'High hip', 'expanded', HP),
      len('hip_crease', 'Hip joint / crease line', 'expanded', HP),
      t('hip_notes', 'Seated / crease notes', 'expanded', { group: HP }),

      ...pair('elbow', 'Elbow', 'expanded', AH),
      ...pair('upper_forearm', 'Upper forearm', 'expanded', AH),
      ...pair('hand_circ', 'Hand circumference', 'expanded', AH),
      ...pair('hand_length', 'Hand length', 'expanded', AH),
      ...pair('sleeve', 'Sleeve length', 'expanded', AH),
      t('finger_notes', 'Finger circumferences / lengths', 'expanded', { group: AH, placeholder: 'R ring 2.68 in · L index 2.5 in' }),

      ...pair('below_knee', 'Below knee', 'expanded', LF),
      ...pair('shin', 'Shin', 'expanded', LF),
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
    id: 'edema',
    title: 'Edema & swelling',
    icon: 'water-outline',
    tint: 'indigo',
    subtitle: '2–5 daily check-ins · circumference, ratings and notes',
    fields: [
      {
        key: 'edema_slot',
        label: 'Check-in slot',
        type: 'select',
        tier: 'core',
        options: ['Morning', 'Evening'],
      },
      {
        key: 'edema_location',
        label: 'Location',
        type: 'select',
        tier: 'core',
        options: ['Ankle', 'Lower leg / calf', 'Foot', 'Hand', 'Other'],
      },
      r('edema_puffiness', 'Puffiness (0–4)', 'core', { min: 0, max: 4 }),
      r('edema_tightness', 'Tightness (0–4)', 'core', { min: 0, max: 4 }),
      t('edema_elevation_note', 'Elevation / response note', 'core', { placeholder: 'Elevated 30 min · felt looser' }),
      t('edema_notes', 'Notes', 'core', { placeholder: 'Where, when it started, what you noticed' }),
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
            n(`${p}_axis`, `${eye} AXIS`, kind === 'Glasses' ? 'core' : 'expanded', { group, digits: 0, placeholder: '1–180' }),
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
      n('rx_pd', 'Pupillary distance (PD)', 'core', { unit: 'mm', group: 'Glasses Rx' }),
      n('pd_left', 'Monocular PD · L', 'expanded', { unit: 'mm', group: 'Glasses Rx' }),
      n('pd_right', 'Monocular PD · R', 'expanded', { unit: 'mm', group: 'Glasses Rx' }),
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
    subtitle: 'Clarity and strain through the day, not your Rx',
    fields: [
      {
        key: 'eye_time',
        label: 'Time of day',
        type: 'select',
        tier: 'core',
        options: ['Morning', 'Midday', 'Evening', 'Night drive'],
      },
      r('eye_clarity', 'Clarity (5 = sharp)', 'core'),
      r('eye_strain', 'Eye strain', 'core'),
      t('eye_notes', 'Morning vs evening note', 'core', { placeholder: 'Sharp at 6 AM, blurry after 10 h' }),
      r('eye_dryness', 'Dryness', 'expanded'),
      r('eye_glare', 'Glare / halos', 'expanded'),
      r('eye_headache', 'Headache / brow tension', 'expanded'),
      n('screen_time', 'Screen time', 'expanded', { unit: 'h' }),
      t('eye_lighting', 'Screen / lighting conditions', 'expanded', { placeholder: 'Night driving, oncoming glare' }),
      r('eye_floaters', 'Floaters', 'expanded'),
    ],
  },
  {
    id: 'wearable',
    title: 'Wearable & sleep',
    icon: 'watch-variant',
    tint: 'indigo',
    subtitle: 'Typed in from your ring, watch or band app',
    summary: [
      { label: 'Sleep score', icon: 'sleep', key: 'w_sleep_score' },
      { label: 'Readiness', icon: 'battery-charging-medium', key: 'w_readiness' },
      { label: 'Total sleep', icon: 'clock-outline', key: 'w_total_sleep' },
      { label: 'Overnight HRV', icon: 'pulse', key: 'w_hrv' },
    ],
    fields: [
      n('w_sleep_score', 'Sleep score', 'core', { digits: 0 }),
      n('w_readiness', 'Readiness score', 'core', { digits: 0 }),
      n('w_total_sleep', 'Total sleep', 'core', { unit: 'h' }),
      n('w_deep', 'Deep sleep', 'expanded', { unit: 'h' }),
      n('w_rem', 'REM sleep', 'expanded', { unit: 'h' }),
      n('w_light', 'Light sleep', 'expanded', { unit: 'h' }),
      n('w_awake', 'Awake time', 'expanded', { unit: 'min', digits: 0 }),
      n('w_hr', 'Lowest / avg overnight HR', 'core', { unit: 'bpm', digits: 0 }),
      n('w_hrv', 'Overnight HRV', 'core', { unit: 'ms', digits: 0 }),
      n('w_spo2', 'SpO₂ average', 'expanded', { unit: '%' }),
      n('w_resp', 'Respiratory rate', 'expanded', { unit: 'br/min' }),
      t('w_temp', 'Temperature deviation', 'expanded', { signed: true, placeholder: '+0.2' }),
      t('w_device', 'Device', 'expanded', { placeholder: 'Ring, watch or band' }),
    ],
  },
  {
    id: 'training',
    title: 'Training',
    icon: 'dumbbell',
    tint: 'mint',
    subtitle: 'Strength · Conditioning · Mobility · Exertion',
    fields: [
      {
        key: 'session_type',
        label: 'Session type',
        type: 'select',
        tier: 'core',
        options: ['Strength', 'Conditioning', 'Mobility', 'Work exertion'],
      },
      n('train_minutes', 'Duration', 'core', { unit: 'min', digits: 0, combine: 'sum' }),
      n('rpe', 'Exertion RPE (1–10)', 'core', { digits: 0 }),
      n('train_hr_avg', 'Average HR', 'expanded', { unit: 'bpm', digits: 0, combine: 'average' }),
      n('train_hr_max', 'Max HR', 'expanded', { unit: 'bpm', digits: 0 }),
      n('steps', 'Steps', 'expanded', { digits: 0, optIn: 'steps', combine: 'sum' }),
      n('hrv', 'HRV', 'expanded', { unit: 'ms', digits: 0 }),
      n('vo2max', 'VO₂ max estimate', 'expanded', { unit: 'ml/kg/min' }),
      t('exercise_notes', 'Exercise notes', 'expanded', { placeholder: 'Bag rounds 6 × 3 min' }),
      t('recovery_notes', 'Recovery notes', 'expanded', { placeholder: 'Shoulders tight next morning' }),
      t('orthostatic', 'Resting / orthostatic HR notes', 'expanded', { placeholder: 'Lying 64 → standing 82' }),
    ],
  },
];

export const ALL_FIELDS: FieldDef[] = SECTIONS.flatMap((s) => s.fields);

export function fieldByKey(key: string): FieldDef | undefined {
  return ALL_FIELDS.find((f) => f.key === key);
}

/** Where each section is logged now: a Quick Log form on Log, or its own tab. */
export const SECTION_HOME: Record<SectionDef['id'], { route: '/log' | '/nutrition' | '/labs'; form?: QuickFormID }> = {
  vitals: { route: '/log', form: 'general' },
  apnea: { route: '/log', form: 'general' },
  eyes: { route: '/log', form: 'general' },
  body: { route: '/log', form: 'body' },
  edema: { route: '/log', form: 'edema' },
  mind: { route: '/log', form: 'mind' },
  energy: { route: '/log', form: 'daily' },
  training: { route: '/log', form: 'daily' },
  wearable: { route: '/log', form: 'daily' },
  hydration: { route: '/nutrition' },
  vision: { route: '/labs' },
};

export const sectionByID = (id: SectionDef['id']) => SECTIONS.find((x) => x.id === id);

export const BODY_KEYS = new Set(SECTIONS.find((x) => x.id === 'body')?.fields.map((f) => f.key) ?? []);

export const QUICK_TAGS: string[] = [];
