/**
 * Deterministic on-device data as each older schema wrote it. Every id is synthetic; nothing here is
 * a real reading. Dates run back from NOW so the 90-day window and several month boundaries are crossed.
 */
export const NOW = new Date(2026, 11, 13, 12, 0, 0).getTime();
export const AT = new Date(NOW).toISOString();

const at = (daysAgo: number, h: number, m = 0) => new Date(2026, 11, 13 - daysAgo, h, m, 0).toISOString();
const day = (daysAgo: number) => {
  const d = new Date(2026, 11, 13 - daysAgo);
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
};

export interface Fixture {
  seed: Record<string, string>;
  expected: Record<string, number>;
  seedState: (key: string) => Record<string, unknown>;
  seedSelection: string[];
}

export function fixture(schema: number): Fixture {
  const withSample = schema < 3;
  const entries: Record<string, unknown>[] = [];
  for (let i = 0; i < 400; i += 3) {
    entries.push({ id: `e-${i}`, profileID: 'p-1', measuredAt: at(i, 7, 15), values: { weight: String(390 - i / 20), systolic: String(120 + (i % 7)) } });
  }
  entries.push({ id: 'e-eye', profileID: 'p-1', measuredAt: at(380, 10), values: { sph_od: '-2.25' } });
  entries.push({ id: 'e-dateonly', profileID: 'p-1', measuredAt: day(200), values: { waist: '52' } });
  if (withSample) entries.push({ id: 'seed-e-1', profileID: 'p-michael', measuredAt: at(1, 8), values: { weight: '1' } });

  const meals: Record<string, unknown>[] = [];
  for (let i = 0; i < 400; i += 2) {
    meals.push({ id: `m-${i}`, profileID: 'p-1', slotID: 'slot-a', eatenAt: at(i, 18, 30), name: `Meal ${i}`, macros: { calories: 900, protein: 60, fat: 50, carbs: 30, fiber: 8 } });
  }
  meals.push({ id: 'm-edge', profileID: 'p-1', slotID: 'slot-a', eatenAt: new Date(2026, 5, 30, 23, 59).toISOString(), name: 'Month edge', macros: { calories: 1 } });
  if (withSample) meals.push({ id: 'seed-m-1', profileID: 'p-michael', slotID: 'slot-1', eatenAt: at(1, 12), name: 'Sample' });

  const marks: Record<string, unknown>[] = [];
  for (let i = 0; i < 200; i += 1) marks.push({ medID: 'med-1', profileID: 'p-1', day: day(i), slot: 'am', status: 'taken', at: at(i, 6) });

  const saved = [
    { id: 'sv-1', profileID: 'p-1', name: 'Eggs and bacon', macros: { calories: 600 } },
    { id: 'sv-2', profileID: 'p-1', name: 'Steak plate', macros: { calories: 1100 }, createdAt: at(30, 9), updatedAt: at(10, 9) },
  ];
  if (withSample) saved.push({ id: 'seed-sv-1', profileID: 'p-michael', name: 'Sample preset', macros: { calories: 1 } });

  const slots = [{ id: 'slot-a', profileID: 'p-1', name: 'Shutdown meal' }, ...(withSample ? [{ id: 'slot-1', profileID: 'p-michael', name: 'Breakfast' }] : [])];
  const results = [
    { id: 'lr-1', profileID: 'p-1', analyte: 'a1c', value: '6.1', unit: '%', date: day(120) },
    { id: 'lr-2', profileID: 'p-1', analyte: 'ldl', value: '131', unit: 'mg/dL', date: day(10) },
    ...(withSample ? [{ id: 'seed-lr-1', profileID: 'p-michael', analyte: 'a1c', value: '5', unit: '%', date: day(5) }] : []),
  ];
  const meds = [{ id: 'med-1', profileID: 'p-1', name: 'Example med', dose: '10 mg', startDate: day(300) }];
  const conditions = [{ id: 'c-1', profileID: 'p-1', name: 'Example condition', diagnosedAt: day(800) }, { id: 'c-2', profileID: 'p-1', name: 'No date' }];

  const picks = ['vital:weight', 'vital:systolic', 'macro:net_carbs', 'macro:protein'];
  const selection = schema >= 4 ? [...picks, 'macro:carbs', 'micro:total_sugar', 'micro:natural_sugar'] : picks;

  const stores: Record<string, unknown> = {
    'vl-profiles': { state: { profiles: [{ id: 'p-1', name: 'Me' }, ...(withSample ? [{ id: 'p-michael', name: 'Michael' }] : [])], activeID: 'p-1' }, version: 0 },
    'vl-log': { state: { entries, drafts: { 'p-1': { weight: '388' }, ...(withSample ? { 'p-michael': {} } : {}) } }, version: 0 },
    'vl-nutrition': {
      state: {
        meals,
        saved,
        slots,
        recipes: [{ id: 'r-1', profileID: 'p-1', name: 'Chili', servings: 4 }],
        plans: [{ id: 'pl-1', profileID: 'p-1', day: day(-3), name: 'Planned chili' }],
        tiers: { 'p-1': { primary: ['net_carbs', 'protein', 'fat', 'calories', 'fiber', 'sodium'], secondary: ['potassium'] } },
        pasteAliases: { 'p-1': { 'big mac': 'Burger' } },
      },
      version: schema >= 3 ? 2 : 0,
    },
    'vl-labs': { state: { results, meds, conditions, topics: [] }, version: 0 },
    'vl-selection': { state: { byProfile: { 'p-1': selection } }, version: 0 },
    'vl-annotations': { state: { notes: [{ id: 'n-1', profileID: 'p-1', day: day(150), text: 'Started new shift' }] }, version: 0 },
    'vl-doses': { state: { marks }, version: 0 },
    'vl-settings': { state: { onboarded: true, theme: 'system' }, version: 0 },
    'vl-wearables': { state: { imports: withSample ? { 'p-michael': { sample: true } } : {}, days: withSample ? [{ id: 'w-1', profileID: 'p-michael', day: day(2) }] : [] }, version: 0 },
  };

  const seed: Record<string, string> = {};
  for (const [k, v] of Object.entries(stores)) seed[k] = JSON.stringify(v);
  if (schema > 1) seed['vl-schema-version'] = String(schema);

  const real = (rows: Record<string, unknown>[]) => rows.filter((r) => !String(r.id ?? '').startsWith('seed-')).length;
  return {
    seed,
    expected: {
      'Log entries': real(entries),
      Meals: real(meals),
      'Dose marks': marks.length,
      'Lab results': real(results),
      Medications: meds.length,
      Recipes: 1,
      'Planned meals': 1,
      'Chart notes': 1,
    },
    seedState: (key) => (stores[key] as { state: Record<string, unknown> }).state,
    seedSelection: picks,
  };
}
