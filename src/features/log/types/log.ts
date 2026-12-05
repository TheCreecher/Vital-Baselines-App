import type { UnitKind } from '@/features/profile/types/profile';

export type FieldType = 'number' | 'text' | 'rating' | 'select' | 'date';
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
}

export type SectionID = 'vitals' | 'apnea' | 'hydration' | 'energy' | 'body' | 'eyes' | 'vision' | 'training';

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
}

export interface LogState {
  entries: LogEntry[];
  drafts: Record<string, Draft>;
  customFields: CustomField[];
  customTags: string[];
  celebratedStreak: Record<string, boolean>;
  measureCadence: Record<string, MeasureCadence>;
  setMeasureCadence: (profileID: string, c: MeasureCadence) => void;
  setDraftValue: (profileID: string, key: string, value: FieldValue | undefined) => void;
  setDraftMeta: (profileID: string, patch: Partial<Omit<Draft, 'values' | 'tags'>>) => void;
  toggleTag: (profileID: string, tag: string) => void;
  copyPrevious: (profileID: string, keys: string[]) => void;
  saveDraft: (profileID: string, lastMealFallback?: string) => LogEntry | null;
  deleteEntry: (id: string) => void;
  addCustomField: (profileID: string, label: string, group: string) => void;
  removeCustomField: (id: string) => void;
  addCustomTag: (tag: string) => void;
  markCelebrated: (profileID: string) => void;
}
