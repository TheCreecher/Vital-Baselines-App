import type { CustomMarker } from '@/features/labs/types/labs';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import type { CustomField, SectionID } from '@/features/log/types/log';
import { sectionByID } from '@/features/log/utils/catalog';
import type { MicroDef } from '@/features/nutrition/types/nutrition';
import type { PickGroup, PickItem } from '@/features/selection/types/selection';
import type { Purpose } from '@/features/settings/types/settings-state';

export const SECTION_PURPOSE: Record<SectionID, Purpose[]> = {
  wearable: ['health', 'fitness'],
  vitals: ['health', 'fitness'],
  hydration: ['health'],
  energy: ['health'],
  eyes: ['health'],
  training: ['fitness'],
  body: ['tailoring', 'fitness'],
  edema: ['tailoring', 'fitness'],
  apnea: ['health'],
  vision: ['labs'],
  mind: ['mental'],
};

export const SESSION_ITEMS: PickItem[] = [
  { key: 'session:measured', label: 'Measurement time' },
  { key: 'session:wake', label: 'Wake-up time' },
  { key: 'session:sleep', label: "Last night's sleep" },
  { key: 'session:fasting', label: 'Fasting window' },
];

export const MACRO_ITEMS: PickItem[] = [
  { key: 'macro:calories', label: 'Calories' },
  { key: 'macro:protein', label: 'Protein' },
  { key: 'macro:carbs', label: 'Total carbs' },
  { key: 'macro:netCarbs', label: 'Net carbs' },
  { key: 'macro:fat', label: 'Fat' },
  { key: 'macro:fiber', label: 'Fiber' },
];

/** Journal and condition tags ride in the mind family; their screens come with the journal. */
export const MIND_EXTRA_ITEMS: PickItem[] = [
  { key: 'mind:journal', label: 'Journal' },
  { key: 'mind:tags', label: 'Condition tags' },
];

const CORE_MICROS = ['sodium', 'potassium', 'magnesium', 'calcium', 'iron', 'zinc', 'vitamin_d', 'b12', 'omega3', 'sat_fat', 'added_sugar', 'total_sugar', 'natural_sugar', 'sugar_alcohol', 'cholesterol'];

export type AddKind = 'field' | 'micro' | 'marker' | null;

export interface PickCategory {
  id: string;
  group: PickGroup;
  title: string;
  items: PickItem[];
  add: AddKind;
  section?: SectionID;
}

const SECTION_ROWS: { group: PickGroup; id: SectionID; title: string }[] = [
  { group: 'Daily', id: 'wearable', title: 'Wearable & sleep' },
  { group: 'Daily', id: 'energy', title: 'Energy, readiness & symptoms' },
  { group: 'Daily', id: 'mind', title: 'Mental health & behavior' },
  { group: 'Daily', id: 'eyes', title: 'Vision fluctuations' },
  { group: 'Daily', id: 'edema', title: 'Edema & swelling' },
  { group: 'Daily', id: 'vitals', title: 'Core vitals & health metrics' },
  { group: 'Daily', id: 'training', title: 'Training, conditioning & exertion' },
  { group: 'Periodic', id: 'apnea', title: 'Sleep apnea & PAP' },
  { group: 'Periodic', id: 'body', title: 'Tailoring & body measurements' },
  { group: 'Exams & Labs', id: 'vision', title: 'Vision prescription' },
  { group: 'Nutrition', id: 'hydration', title: 'Hydration & electrolytes' },
];

export function buildCategories(profileID: string, customFields: CustomField[], customMarkers: CustomMarker[], micros: MicroDef[]): PickCategory[] {
  const sectionCats: PickCategory[] = SECTION_ROWS.map((row) => {
    const def = sectionByID(row.id);
    const custom = customFields.filter((c) => c.profileID === profileID && (c.section ?? 'body') === row.id).map((c) => ({ key: c.id, label: c.label }));
    return {
      id: row.id,
      group: row.group,
      title: row.title,
      section: row.id,
      add: 'field' as const,
      items: [...(def?.fields ?? []).map((f) => ({ key: f.key, label: f.label })), ...custom, ...(row.id === 'mind' ? MIND_EXTRA_ITEMS : [])],
    };
  });
  const markers = customMarkers.filter((m) => m.profileID === profileID).length;
  return [
    { id: 'session', group: 'Daily', title: 'Session context & timing', items: SESSION_ITEMS, add: null },
    ...sectionCats.filter((c) => c.group === 'Daily'),
    ...sectionCats.filter((c) => c.group === 'Periodic'),
    ...sectionCats.filter((c) => c.group === 'Exams & Labs'),
    {
      id: 'labs',
      group: 'Exams & Labs',
      title: 'Lab quick status & panels',
      add: 'marker',
      items: [{ key: 'lab:quick', label: 'Lab quick status card' }, ...PANELS.map((p) => ({ key: `panel:${p.id}`, label: p.id === 'custom' && markers ? `${p.title} (${markers})` : p.title }))],
    },
    { id: 'macros', group: 'Nutrition', title: 'Core macros', items: MACRO_ITEMS, add: null },
    ...sectionCats.filter((c) => c.group === 'Nutrition'),
    { id: 'micros', group: 'Nutrition', title: 'Micronutrients', items: micros.map((m) => ({ key: `micro:${m.key}`, label: `${m.label} (${m.unit})` })), add: 'micro' },
  ];
}

/** A sensible first selection: core fields for the chosen purposes. */
export function defaultKeys(purposes: Purpose[]): string[] {
  const has = (p: Purpose[]) => p.some((x) => purposes.includes(x));
  const keys: string[] = [];
  for (const row of SECTION_ROWS) {
    if (!has(SECTION_PURPOSE[row.id])) continue;
    for (const f of sectionByID(row.id)?.fields ?? []) {
      if (f.tier === 'core' && f.optIn !== 'steps') keys.push(f.key);
    }
  }
  if (purposes.includes('health')) {
    keys.push(...SESSION_ITEMS.map((i) => i.key), ...MACRO_ITEMS.map((i) => i.key), ...CORE_MICROS.map((k) => `micro:${k}`));
  }
  if (purposes.includes('fitness') && !purposes.includes('health')) keys.push('macro:calories', 'macro:protein', 'session:measured');
  if (purposes.includes('labs')) keys.push('lab:quick', ...PANELS.filter((p) => p.tier === 'core').map((p) => `panel:${p.id}`));
  return keys;
}

/** Every pickable key in a log section, custom fields included. */
export function sectionKeys(id: SectionID, profileID: string, customFields: CustomField[]): string[] {
  const own = (sectionByID(id)?.fields ?? []).map((f) => f.key);
  const custom = customFields.filter((c) => c.profileID === profileID && (c.section ?? 'body') === id).map((c) => c.id);
  return [...own, ...custom];
}

/** Everything a pre-picker profile could see: all fields of its purpose sections plus every nutrition and lab item. */
export function legacyKeys(profileID: string, purposes: Purpose[], customFields: CustomField[], customMarkers: CustomMarker[], micros: MicroDef[]): string[] {
  const keys: string[] = [];
  for (const c of buildCategories(profileID, customFields, customMarkers, micros)) {
    if (c.section && !SECTION_PURPOSE[c.section].some((p) => purposes.includes(p))) continue;
    if (c.id === 'labs' && !purposes.includes('labs')) continue;
    keys.push(...c.items.map((i) => i.key));
  }
  return keys;
}

/** Every purpose a set of tracked keys needs: any section with a ticked key contributes its first purpose, plus labs, mental and health for the non-section families. The one derivation both setup's finish step and the Settings picker apply. */
export function purposesForKeys(profileID: string, keys: string[], customFields: CustomField[]): Purpose[] {
  const needed = new Set<Purpose>();
  for (const id of Object.keys(SECTION_PURPOSE) as SectionID[]) {
    if (sectionKeys(id, profileID, customFields).some((k) => keys.includes(k))) needed.add(SECTION_PURPOSE[id][0]);
  }
  if (keys.some((k) => k === 'lab:quick' || k.startsWith('panel:'))) needed.add('labs');
  if (keys.some((k) => k.startsWith('mind:'))) needed.add('mental');
  if (keys.some((k) => k.startsWith('session:') || k.startsWith('macro:') || k.startsWith('micro:'))) needed.add('health');
  return Array.from(needed);
}

/** The core subset of a category, used by "Core Only" in + Add Node. */
export function coreKeysFor(cat: PickCategory): string[] {
  if (cat.section) {
    const core = new Set((sectionByID(cat.section)?.fields ?? []).filter((f) => f.tier === 'core').map((f) => f.key));
    return cat.items.filter((i) => core.has(i.key) || i.key.startsWith('custom_') || i.key.startsWith('mind:')).map((i) => i.key);
  }
  if (cat.id === 'micros') return CORE_MICROS.map((k) => `micro:${k}`).filter((k) => cat.items.some((i) => i.key === k));
  if (cat.id === 'labs') return ['lab:quick', ...PANELS.filter((p) => p.tier === 'core').map((p) => `panel:${p.id}`)];
  return cat.items.map((i) => i.key);
}
