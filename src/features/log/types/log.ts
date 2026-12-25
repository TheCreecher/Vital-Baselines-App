import type { UnitKind } from '@/features/profile/types/profile';

export type FieldType = 'number' | 'text' | 'rating' | 'select' | 'date' | 'toggle';
export type Tier = 'core' | 'expanded';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  tier: Tier;
  unitKind?: UnitKind;
  unit?: string;
  digits?: number;
  group?: string;
  /** Shared key of an L/R pair, used for the symmetry callout. */
  pair?: string;
  side?: 'L' | 'R';
  options?: string[];
  placeholder?: string;
  /** Text fields that accept signed decimals (Rx values). */
  signed?: boolean;
  /** Hidden unless the matching setting is on. */
  optIn?: 'steps';
  min?: number;
  max?: number;
  cadence?: NodeCadence;
  /** How several saves on one day add up in the running summary. Missing means latest. */
  combine?: Combine;
}

export type Combine = 'sum' | 'latest' | 'average';

export type NodeCadence = 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Bi-Annual' | 'Annually' | 'As-Needed';
export type CustomType = 'number' | 'text' | 'rating' | 'toggle';

export type SectionID = 'vitals' | 'apnea' | 'hydration' | 'energy' | 'body' | 'edema' | 'eyes' | 'vision' | 'training' | 'wearable' | 'mind';

export type Cadence = 'daily' | 'periodic' | 'exams';
export type MeasureCadence = 'monthly' | 'biannual';

export interface SummaryItem {
  label: string;
  icon: string;
  /** A field key, or a derived key handled by the summary renderer. */
  key: string;
}

export interface SectionDef {
  id: SectionID;
  title: string;
  icon: string;
  tint: 'violet' | 'indigo' | 'mint';
  subtitle?: string;
  summary?: SummaryItem[];
  fields: FieldDef[];
}

export type FieldValue = number | string;

export interface LogEntry {
  id: string;
  profileID: string;
  measuredAt: string;
  wakeAt?: string;
  bedAt?: string;
  sleepHours?: number;
  timeInBedHours?: number;
  lastMealAt?: string;
  fastingHours?: number;
  values: Record<string, FieldValue>;
  tags: string[];
  /** Set when one section card saved this entry on its own; master saves leave it out. */
  section?: SectionID;
  /** ISO 8601. Rows saved before schema 5 are backfilled from `measuredAt`. */
  createdAt?: string;
  updatedAt?: string;
}

export interface Draft {
  /** null means "now" — the measurement time follows the clock until edited. */
  measuredAt: string | null;
  wakeAt?: string;
  bedAt?: string;
  sleepHours?: number;
  timeInBedHours?: number;
  /** Overrides the latest logged meal as the fasting start. */
  lastMealAt?: string;
  values: Record<string, FieldValue>;
  tags: string[];
}

export interface CustomField {
  id: string;
  profileID: string;
  label: string;
  group: string;
  /** Missing on fields made before custom metrics covered every section: those are body measurements. */
  section?: SectionID;
  type?: CustomType;
  unit?: string;
  cadence?: NodeCadence;
  tier?: Tier;
  min?: number;
  max?: number;
}

export type CustomFieldInput = Omit<CustomField, 'id' | 'profileID'>;

export interface SaveDraftOptions {
  keys?: string[];
  tags?: boolean;
  session?: boolean;
  section?: SectionID;
  lastMealFallback?: string;
  /** When the draft has no measured time of its own: the selected past day, at a time on it. */
  defaultAt?: string;
}

export interface LogState {
  entries: LogEntry[];
  drafts: Record<string, Draft>;
  customFields: CustomField[];
  customTags: string[];
  celebratedStreak: Record<string, boolean>;
  measureCadence: Record<string, MeasureCadence>;
  setMeasureCadence: (profileID: string, c: MeasureCadence) => void;
  /** Profile → how many edema check-ins a day (2–5). */
  edemaChecks: Record<string, number>;
  setEdemaChecks: (profileID: string, n: number) => void;
  /** `${profileID}:${familyID}` → how often that family is logged, set by + Add Node. */
  nodeCadence: Record<string, NodeCadence>;
  setNodeCadence: (profileID: string, familyID: string, c: NodeCadence) => void;
  setDraftValue: (profileID: string, key: string, value: FieldValue | undefined) => void;
  setDraftMeta: (profileID: string, patch: Partial<Omit<Draft, 'values' | 'tags'>>) => void;
  toggleTag: (profileID: string, tag: string) => void;
  copyPrevious: (profileID: string, keys: string[]) => void;
  /** Profile → the field keys in that person's Daily Quick Log form. */
  dailyForm: Record<string, string[]>;
  setDailyForm: (profileID: string, keys: string[]) => void;
  /** With `keys`, saves only those keys (plus tags/session when asked) and leaves the rest of the draft; without, saves the whole draft. */
  saveDraft: (profileID: string, opts?: SaveDraftOptions) => LogEntry | null;
  /** Saves only `keys` from the draft as their own entry; the rest of the draft stays unsaved. */
  saveSection: (profileID: string, sectionID: SectionID, keys: string[], lastMealFallback?: string, defaultAt?: string) => LogEntry | null;
  /** Replaces a saved entry's values in place (blank values are dropped); an entry left with nothing is removed. */
  updateEntry: (id: string, values: Record<string, FieldValue>) => void;
  deleteEntry: (id: string) => void;
  addCustomField: (profileID: string, input: CustomFieldInput) => string;
  removeCustomField: (id: string) => void;
  addCustomTag: (tag: string) => void;
  markCelebrated: (profileID: string) => void;
}
