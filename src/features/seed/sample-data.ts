import { useLabsStore } from '@/features/labs/store/labs-store';
import type { LabResult, PanelID } from '@/features/labs/types/labs';
import { archivedRows, removeArchivedWhere } from '@/lib/archive';
import { useLogStore } from '@/features/log/store/log-store';
import type { FieldValue, LogEntry } from '@/features/log/types/log';
import { DEFAULT_TARGETS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Meal, MealImage, MealSlot, Nutrients, SavedMeal } from '@/features/nutrition/types/nutrition';
import { useWearablesStore } from '@/features/wearables/store/wearables-store';
import { dayKey, daysAgo } from '@/lib/dates';

const SEED = 20261205;
let s = SEED;
function rand(): number {
  s = (s * 1664525 + 1013904223) % 4294967296;
  return s / 4294967296;
}
const jitter = (amp: number) => (rand() - 0.5) * 2 * amp;
const r1 = (v: number) => Math.round(v * 10) / 10;
const r0 = (v: number) => Math.round(v);

/** The profile the sample is loaded into; set by loadSampleData. */
let P = '';
const HISTORY_DAYS = 90;

interface MealTemplate extends Nutrients {
  name: string;
  image?: MealImage;
}

const micros = (o: Record<string, number>) => o;

const MEAL1: MealTemplate[] = [
  {
    name: 'Oats with protein, banana & almonds',
    image: 'oats-banana',
    calories: 520,
    protein: 35,
    carbs: 64,
    fiberSoluble: 4,
    fiberInsoluble: 5,
    fat: 14,
    micros: micros({ vitamin_d: 6, calcium: 380, iron: 5, potassium: 1450, sodium: 620, magnesium: 160, zinc: 4, b12: 1.2, vitamin_c: 12, omega3: 0.3, sat_fat: 3, mono_fat: 6, poly_fat: 3, trans_fat: 0, cholesterol: 40, added_sugar: 6, sugar_alcohol: 0 }),
  },
  {
    name: 'Eggs, avocado & turkey sausage',
    image: 'oats-banana',
    calories: 610,
    protein: 42,
    carbs: 18,
    fiberSoluble: 3,
    fiberInsoluble: 6,
    fat: 40,
    micros: micros({ vitamin_d: 4, calcium: 140, iron: 4, potassium: 1100, sodium: 980, magnesium: 80, zinc: 4, b12: 1.6, vitamin_c: 14, omega3: 0.2, sat_fat: 11, mono_fat: 18, poly_fat: 6, trans_fat: 0, cholesterol: 420, added_sugar: 1, sugar_alcohol: 0 }),
  },
  {
    name: 'Protein oats',
    image: 'protein-oats',
    calories: 420,
    protein: 30,
    carbs: 48,
    fiberSoluble: 4,
    fiberInsoluble: 4,
    fat: 12,
    micros: micros({ vitamin_d: 5, calcium: 320, iron: 4, potassium: 900, sodium: 380, magnesium: 120, zinc: 3, b12: 1, vitamin_c: 18, omega3: 0.4, sat_fat: 3, mono_fat: 5, poly_fat: 3, trans_fat: 0, cholesterol: 30, added_sugar: 5, sugar_alcohol: 0 }),
  },
];

const MEAL2: MealTemplate[] = [
  {
    name: 'Chicken, rice & broccoli',
    image: 'chicken-rice',
    calories: 610,
    protein: 48,
    carbs: 72,
    fiberSoluble: 2,
    fiberInsoluble: 4,
    fat: 18,
    micros: micros({ vitamin_d: 2, calcium: 140, iron: 3, potassium: 1150, sodium: 820, magnesium: 110, zinc: 4, b12: 0.6, vitamin_c: 90, omega3: 0.2, sat_fat: 4, mono_fat: 7, poly_fat: 4, trans_fat: 0, cholesterol: 120, added_sugar: 1, sugar_alcohol: 0 }),
  },
  {
    name: 'Chicken bowl',
    image: 'chicken-bowl',
    calories: 610,
    protein: 48,
    carbs: 72,
    fiberSoluble: 3,
    fiberInsoluble: 5,
    fat: 18,
    micros: micros({ vitamin_d: 2, calcium: 160, iron: 4, potassium: 1300, sodium: 900, magnesium: 120, zinc: 4, b12: 0.6, vitamin_c: 60, omega3: 0.2, sat_fat: 4, mono_fat: 8, poly_fat: 4, trans_fat: 0, cholesterol: 120, added_sugar: 2, sugar_alcohol: 0 }),
  },
  {
    name: 'Greek yogurt bowl',
    image: 'greek-yogurt',
    calories: 350,
    protein: 25,
    carbs: 36,
    fiberSoluble: 2,
    fiberInsoluble: 3,
    fat: 10,
    micros: micros({ vitamin_d: 3, calcium: 420, iron: 1, potassium: 700, sodium: 160, magnesium: 60, zinc: 2, b12: 1.4, vitamin_c: 30, omega3: 0.3, sat_fat: 5, mono_fat: 3, poly_fat: 1, trans_fat: 0, cholesterol: 25, added_sugar: 8, sugar_alcohol: 0 }),
  },
  {
    name: 'Steak, potatoes & green beans',
    calories: 780,
    protein: 58,
    carbs: 54,
    fiberSoluble: 3,
    fiberInsoluble: 5,
    fat: 34,
    micros: micros({ vitamin_d: 1, calcium: 90, iron: 6, potassium: 1600, sodium: 1050, magnesium: 120, zinc: 10, b12: 3.2, vitamin_c: 30, omega3: 0.1, sat_fat: 13, mono_fat: 14, poly_fat: 2, trans_fat: 1, cholesterol: 160, added_sugar: 0, sugar_alcohol: 0 }),
  },
];

function seedLog(): void {
  const entries: LogEntry[] = [];
  for (let d = HISTORY_DAYS; d >= 2; d -= 1) {
    const p = (HISTORY_DAYS - d) / (HISTORY_DAYS - 2);
    if (d > 3 && rand() < 0.12) continue;
    const measured = daysAgo(d, 5 + Math.floor(rand() * 2), Math.floor(rand() * 59));
    const sleep = r1(6.4 + jitter(0.9));
    const weight = d === 2 ? 392.0 : r1(409.2 - 17.2 * p + jitter(0.9));
    const values: Record<string, FieldValue> = {
      weight,
      body_fat: r1(36.6 - 1.7 * p + jitter(0.25)),
      skeletal_muscle: r1(30.8 + 0.5 * p + jitter(0.2)),
      body_water: r1(46.5 + 0.6 * p + jitter(0.3)),
      rhr: r0(73 - 5 * p + jitter(2)),
      bp_sys: r0(139 - 7 * p + jitter(3)),
      bp_dia: r0(89 - 5 * p + jitter(2)),
      ahi: r1(4.6 - 1.4 * p + jitter(0.6)),
      ahi_events: r0((4.6 - 1.4 * p) * sleep),
      awakenings: r0(2 + rand() * 2),
      pressure_min: 8,
      pressure_max: 14,
      pressure_wake: r1(10.6 + jitter(0.8)),
      pressure_p95: r1(12.9 + jitter(0.6)),
      pap_usage: r1(sleep + 0.3 + jitter(0.2)),
      spo2_avg: r0(94 + rand() * 2),
      spo2_min: r0(86 + rand() * 4),
      leak_avg: r1(6 + jitter(3)),
      fluid_water: r0(60 + jitter(14)),
      fluid_zero: r0(20 + jitter(8)),
      fluid_coffee: r0(12 + jitter(4)),
      sodium: r0(2600 - 300 * p + jitter(250)),
      potassium: r0(3200 + 600 * p + jitter(300)),
      magnesium: r0(330 + 80 * p + jitter(40)),
      calcium: r0(900 + jitter(150)),
      energy: Math.max(1, Math.min(5, r0(3 + jitter(1.4)))),
      mood: Math.max(1, Math.min(5, r0(3 + jitter(1.2)))),
      soreness: Math.max(1, Math.min(5, r0(2 + jitter(1.2)))),
      stress: Math.max(1, Math.min(5, r0(3 + jitter(1.2)))),
      clarity: Math.max(1, Math.min(5, r0(3 + jitter(1.2)))),
      gi: Math.max(1, Math.min(5, r0(4 + jitter(1)))),
      screen_time: r1(5 + jitter(1.2)),
      steps: r0(4200 + 2500 * p + jitter(1500)),
    };
    if (d % 7 === 2) {
      Object.assign(values, {
        mid_chest: r1(59.4 - 1.4 * p),
        natural_waist: r1(58.6 - 2.1 * p),
        full_hip: r1(61.2 - 1.3 * p),
        bicep_flexed_l: r1(18.1 - 0.2 * p),
        bicep_flexed_r: r1(18.6 - 0.2 * p),
        upper_thigh_l: r1(33.4 - 0.8 * p),
        upper_thigh_r: r1(33.0 - 0.8 * p),
        calf_l: r1(20.2 - 0.3 * p),
        calf_r: r1(20.0 - 0.3 * p),
        lower_neck: r1(21.4 - 0.5 * p),
        iop_od: r0(15 + jitter(1.5)),
        iop_os: r0(16 + jitter(1.5)),
        eye_strain: r0(3 + jitter(1)),
      });
    }
    if (d === 30) {
      Object.assign(values, {
        va_od_cc: '20/20',
        va_os_cc: '20/25',
        va_od_sc: '20/60',
        va_os_sc: '20/70',
        gl_od_sph: '-1.75',
        gl_od_cyl: '-0.50',
        gl_od_axis: '90',
        gl_os_sph: '-2.00',
        gl_os_cyl: '-0.75',
        gl_os_axis: '85',
        rx_pd: 66,
        lens_material: 'Polycarbonate · anti-glare',
        exam_date: daysAgo(d, 10).toISOString(),
        exam_kind: 'Annual exam',
      });
    }
    if (rand() < 0.45) {
      Object.assign(values, {
        session_type: rand() < 0.5 ? 'Shift exertion' : 'Mobility / stretching',
        train_minutes: r0(25 + rand() * 30),
        train_hr_avg: r0(102 + jitter(10)),
        train_hr_max: r0(132 + jitter(12)),
        rpe: r0(5 + jitter(2)),
      });
    }
    entries.push({
      id: `seed-e-${d}-${P}`,
      profileID: P,
      measuredAt: measured.toISOString(),
      wakeAt: daysAgo(d, 5, 30 + Math.floor(rand() * 45)).toISOString(),
      sleepHours: sleep,
      timeInBedHours: r1(sleep + 0.6),
      fastingHours: r1(14 + jitter(1.4)),
      values,
      tags: rand() < 0.3 ? ['tired'] : [],
    });
  }

  useLogStore.setState({ entries: [...useLogStore.getState().entries, ...entries] });
}

function seedNutrition(): void {
  const slots: MealSlot[] = [
    { id: `seed-slot-1-${P}`, profileID: P, name: 'Sample meal 1', label: 'Pre-Shift', defaultMinutes: 6 * 60 + 30, order: 1 },
    { id: `seed-slot-2-${P}`, profileID: P, name: 'Sample meal 2', label: 'Post-Shift', defaultMinutes: 19 * 60 + 15, order: 2 },
  ];
  const meals: Meal[] = [];
  const now = Date.now();
  for (let d = HISTORY_DAYS; d >= 0; d -= 1) {
    const p = (HISTORY_DAYS - d) / HISTORY_DAYS;
    const t1 = d === 0 ? MEAL1[0] : MEAL1[Math.floor(rand() * MEAL1.length)];
    const t2 = d === 0 ? MEAL2[0] : MEAL2[Math.floor(rand() * MEAL2.length)];
    const carbScale = d === 0 ? 1 : 1.35 - 0.45 * p + jitter(0.12);
    const at1 = daysAgo(d, 6, 30);
    const at2 = daysAgo(d, 19, 15);
    if (at1.getTime() <= now) meals.push(fromTemplate(`seed-m1-${d}-${P}`, slots[0].id, t1, at1, carbScale));
    if (at2.getTime() <= now) meals.push(fromTemplate(`seed-m2-${d}-${P}`, slots[1].id, t2, at2, carbScale));
  }
  const saved: SavedMeal[] = [MEAL1[2], MEAL2[1], MEAL2[2]].map((t, i) => ({ ...t, id: `seed-sv-${i}-${P}`, profileID: P }));
  const n = useNutritionStore.getState();
  useNutritionStore.setState({
    slots: [...n.slots, ...slots],
    meals: [...n.meals, ...meals],
    saved: [...n.saved, ...saved],
    targets: { ...n.targets, [P]: n.targets[P] ?? DEFAULT_TARGETS },
  });
}

function fromTemplate(id: string, slotID: string, t: MealTemplate, at: Date, carbScale: number): Meal {
  return {
    ...t,
    id,
    profileID: P,
    slotID,
    carbs: Math.round(t.carbs * carbScale),
    eatenAt: at.toISOString(),
  };
}

function seedLabs(): void {
  const recent = daysAgo(3, 8, 0).toISOString();
  const prior = daysAgo(390, 8, 0).toISOString();
  const pairs: [PanelID, Record<string, number>, Record<string, number>][] = [
    [
      'cmp',
      { glucose: 104, bun: 16, creatinine: 1.02, egfr: 92, sodium: 140, potassium: 4.2, chloride: 102, co2: 25, calcium: 9.4, protein: 7.1, albumin: 4.3, bilirubin: 0.7, alp: 88, ast: 30, alt: 32 },
      { glucose: 98, bun: 15, creatinine: 0.98, egfr: 96, sodium: 139, potassium: 4.4, chloride: 101, co2: 26, calcium: 9.5, protein: 7.2, albumin: 4.4, bilirubin: 0.6, alp: 82, ast: 26, alt: 28 },
    ],
    ['lipid', { total_chol: 182, ldl: 94, hdl: 38, trig: 196, vldl: 39 }, { total_chol: 188, ldl: 102, hdl: 41, trig: 168, vldl: 34 }],
    ['a1c', { a1c: 5.75 }, { a1c: 5.4 }],
    ['cbc', { wbc: 6.0, rbc: 4.9, hgb: 14.8, hct: 44, plt: 248 }, { wbc: 5.8, rbc: 5.0, hgb: 15.1, hct: 45, plt: 236 }],
    ['thyroid', { tsh: 2.33, ft3: 3.0, ft4: 1.1 }, { tsh: 2.1, ft3: 3.1, ft4: 1.2 }],
    ['hormones', { total_t: 494, free_t: 82, shbg: 24, e2: 31 }, { total_t: 524, free_t: 88, shbg: 26, e2: 29 }],
    ['vitamins', { vitd: 21, ferritin: 160, b12: 410 }, { vitd: 26, ferritin: 148, b12: 455 }],
  ];
  const results: LabResult[] = pairs.flatMap(([panelID, before, after]) => [
    { id: `seed-lr-${panelID}-a-${P}`, profileID: P, panelID, date: prior, values: before },
    { id: `seed-lr-${panelID}-b-${P}`, profileID: P, panelID, date: recent, values: after },
  ]);
  const l = useLabsStore.getState();
  useLabsStore.setState({
    results: [...l.results, ...results],
    meds: [
      ...l.meds,
      { id: `seed-med-1-${P}`, profileID: P, kind: 'medication', name: 'Lisinopril', purpose: 'For blood pressure', dose: '10 mg', frequency: 'Once daily', timing: 'Morning', startDate: '2022-04-11T08:00:00.000Z' },
      { id: `seed-med-2-${P}`, profileID: P, kind: 'medication', name: 'Atorvastatin', purpose: 'For cholesterol', dose: '20 mg', frequency: 'Once daily', timing: 'Evening', startDate: '2023-09-02T08:00:00.000Z' },
      { id: `seed-med-3-${P}`, profileID: P, kind: 'supplement', name: 'Vitamin D3', purpose: 'Supplement', dose: '2,000 IU', frequency: 'Once daily', timing: 'Morning', startDate: daysAgo(60, 8).toISOString() },
      { id: `seed-med-4-${P}`, profileID: P, kind: 'supplement', name: 'Omega-3 Fish Oil', purpose: 'Supplement', dose: '1,000 mg', frequency: 'Twice daily', timing: 'Morning & Evening', startDate: daysAgo(120, 8).toISOString() },
      { id: `seed-med-5-${P}`, profileID: P, kind: 'medication', name: 'Metformin', purpose: 'For blood sugar', dose: '500 mg', frequency: 'Once daily', timing: 'With meal 1', startDate: daysAgo(3, 8).toISOString() },
      { id: `seed-med-6-${P}`, profileID: P, kind: 'supplement', name: 'Magnesium', purpose: 'Supplement', dose: '400 mg', frequency: 'Once daily', timing: 'Evening', startDate: daysAgo(0, 0, 5).toISOString() },
    ],
    conditions: [
      ...l.conditions,
      { id: `seed-c-1-${P}`, profileID: P, name: 'Hypertension', diagnosedAt: '2022-03-15T12:00:00.000Z', tone: 'rose' },
      { id: `seed-c-2-${P}`, profileID: P, name: 'Elevated LDL cholesterol', diagnosedAt: '2023-08-20T12:00:00.000Z', tone: 'violet' },
    ],
    topics: [
      ...l.topics,
      { id: `seed-t-1-${P}`, profileID: P, text: 'LDL still above optimal range', icon: 'chart-bar' },
      { id: `seed-t-2-${P}`, profileID: P, text: 'Ongoing fatigue despite good sleep', icon: 'weather-night' },
      { id: `seed-t-3-${P}`, profileID: P, text: 'Consider repeat Vitamin D test', icon: 'needle' },
    ],
  });
}

function seedOura() {
  const days = [];
  for (let d = 30; d >= 1; d -= 1) {
    const sleep = r1(6.4 + jitter(0.9));
    const deep = r1(sleep * (0.17 + jitter(0.03)));
    const rem = r1(sleep * (0.21 + jitter(0.03)));
    days.push({
      date: dayKey(daysAgo(d)),
      sleepHours: sleep,
      deepHours: deep,
      remHours: rem,
      lightHours: r1(sleep - deep - rem),
      awakeHours: r1(0.6 + jitter(0.25)),
      hrv: r0(34 + jitter(7) + (30 - d) * 0.15),
      sleepScore: r0(72 + jitter(8)),
      readiness: r0(74 + jitter(9)),
      steps: r0(5200 + jitter(2600)),
      activeCalories: r0(260 + jitter(110)),
    });
  }
  useWearablesStore.getState().seedSample(P, days);
}

const isSample = (x: { id: string }) => x.id.startsWith('seed-');

/** True when any sample rows from the Settings demo helper are on the phone. */
export function hasSampleData(): boolean {
  return (
    useLogStore.getState().entries.some(isSample) ||
    useNutritionStore.getState().meals.some(isSample) ||
    archivedRows<{ id: string }>('entries', null).some(isSample) ||
    archivedRows<{ id: string }>('meals', null).some(isSample) ||
    useLabsStore.getState().results.some(isSample) ||
    useLabsStore.getState().meds.some(isSample)
  );
}

/** Settings → Load sample demo data. Every row carries a `seed-` id so it can be removed exactly. */
export function loadSampleData(profileID: string): void {
  if (hasSampleData()) return;
  P = profileID;
  s = SEED;
  seedLog();
  seedNutrition();
  seedLabs();
  seedOura();
}

/** Removes only the sample rows; anything the person typed in stays. */
export function removeSampleData(): void {
  const keep = <T extends { id: string }>(rows: T[]) => rows.filter((r) => !isSample(r));
  removeArchivedWhere<{ id: string }>('entries', isSample);
  removeArchivedWhere<{ id: string }>('meals', isSample);
  useLogStore.setState({ entries: keep(useLogStore.getState().entries) });
  const n = useNutritionStore.getState();
  useNutritionStore.setState({ slots: keep(n.slots), meals: keep(n.meals), saved: keep(n.saved) });
  const l = useLabsStore.getState();
  useLabsStore.setState({ results: keep(l.results), meds: keep(l.meds), conditions: keep(l.conditions), topics: keep(l.topics) });
  const w = useWearablesStore.getState();
  for (const [pid, imp] of Object.entries(w.imports)) {
    if (imp.sample) useWearablesStore.getState().clearOura(pid);
  }
}
