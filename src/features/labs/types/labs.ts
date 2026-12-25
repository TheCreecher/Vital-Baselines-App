import type { UnitKind } from '@/features/profile/types/profile';

export type PanelID = 'cmp' | 'lipid' | 'a1c' | 'cbc' | 'thyroid' | 'metabolic' | 'vitamins' | 'hormones' | 'custom';

/** Reference groupings a lab report may name. Display only: a marker's values always live in its home panelID. */
export type CommonPanelID = 'cmp' | 'bmp' | 'hepatic' | 'renal' | 'lipid' | 'cbc' | 'cbc_diff' | 'a1c' | 'iron' | 'thyroid';

/** Subheadings inside a long panel (CBC). */
export type MarkerGroup = 'Counts' | 'Indices' | 'Differential %' | 'Differential absolute' | 'Other cells';

export interface MarkerDef {
  key: string;
  label: string;
  short?: string;
  unit: string;
  low?: number;
  high?: number;
  digits?: number;
  unitKind?: UnitKind;
  panelID: PanelID;
  /** Other names a lab report may print. Optional: custom markers saved earlier have none. */
  aliases?: string[];
  /** Common panels this marker is part of, for "Included in" chips. */
  panels?: CommonPanelID[];
  group?: MarkerGroup;
  /** Core markers are the everyday set (CMP, lipids, A1c, CBC counts); everything else is expanded. */
  tier?: 'core' | 'expanded';
}

export interface PanelDef {
  id: PanelID;
  title: string;
  short: string;
  tier: 'core' | 'expanded';
  keyMarker: string;
}

/** The flag or marker printed beside a result ("H", "L", "A", "★"), copied as printed. */
export type LabFlag = 'H' | 'L' | 'A' | '★';

export interface LabResult {
  id: string;
  profileID: string;
  panelID: PanelID;
  date: string;
  fastingHours?: number;
  values: Record<string, number>;
  /** The range printed on this report, per marker, in canonical units. Older results have none. */
  refs?: Record<string, RefRange>;
  /** Printed qualitative results ("Nonreactive", "Negative"), per marker. Numeric values stay in `values`. */
  textValues?: Record<string, string>;
  /** The flag or marker printed beside each result ("H", "L", "A", "★"), copied as printed. */
  flags?: Record<string, LabFlag>;
  /** Results saved together from one imported report share this id. */
  reportID?: string;
  /** The laboratory or health system printed on the report. */
  labName?: string;
  /** The ordering clinician or provider printed on the report. */
  orderingClinician?: string;
  /** The collection date and time printed on the report, as written. */
  collectedAt?: string;
  note?: string;
  source?: 'manual' | 'import';
  /** ISO 8601. Rows saved before schema 5 are backfilled from `date`. */
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomMarker extends MarkerDef {
  profileID: string;
}

export interface Range {
  low?: number;
  high?: number;
  /** Missing means inclusive, which is how every range behaved before these flags existed. */
  lowInclusive?: boolean;
  highInclusive?: boolean;
  /** The printed range, verbatim, when it has no numbers ("Negative") or to show as written. */
  text?: string;
}

export type RefRange = Range;

export type MedKind = 'medication' | 'supplement' | 'treatment' | 'therapy';

export type MedCategory = 'general' | 'mental';

export interface Med {
  id: string;
  profileID: string;
  kind: MedKind;
  name: string;
  purpose: string;
  dose: string;
  frequency: string;
  timing: string;
  startDate: string;
  stopDate?: string;
  /** Older rows have none and count as general. */
  category?: MedCategory;
  /** Prescriber or therapist, as the person writes it. */
  prescriber?: string;
  /** Free-text adherence notes ("missed 2 doses this week"). */
  adherence?: string;
  /** Daily dose slots shown as tappable dots ("AM", "PM"). None means no dose marking. Never set on Therapy. */
  schedule?: { slots: string[] };
  /** Adds a "combined" state to the dots, for a dose taken together with another slot's. */
  allowCombined?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Condition {
  id: string;
  profileID: string;
  name: string;
  diagnosedAt: string;
  resolvedAt?: string;
  tone: 'rose' | 'violet' | 'mint' | 'amber';
  createdAt?: string;
  updatedAt?: string;
}

export interface Topic {
  id: string;
  profileID: string;
  text: string;
  icon: string;
}

export interface LabsState {
  results: LabResult[];
  ranges: Record<string, Record<string, Range>>;
  customMarkers: CustomMarker[];
  meds: Med[];
  conditions: Condition[];
  topics: Topic[];
  checkedTopics: Record<string, boolean>;
  prepNotes: Record<string, string>;
  /** Marker shown on each panel row, per profile. Falls back to the panel's key marker. */
  pins: Record<string, Partial<Record<PanelID, string>>>;
  /** Target retake date (YYYY-MM-DD) per profile and panel. */
  retakes: Record<string, Partial<Record<PanelID, string>>>;
  setPin: (profileID: string, panelID: PanelID, markerKey: string | null) => void;
  setRetake: (profileID: string, panelID: PanelID, date: string | null) => void;
  updateResult: (id: string, patch: Partial<Omit<LabResult, 'id' | 'profileID'>>) => void;
  /** Change the date, facility, ordering clinician or collected time on every panel saved from one report. */
  updateReport: (reportID: string, patch: { date?: string; labName?: string; orderingClinician?: string; collectedAt?: string }) => void;
  setPrepNotes: (profileID: string, text: string) => void;
  addResult: (r: Omit<LabResult, 'id'>) => string;
  deleteResult: (id: string) => void;
  setRange: (profileID: string, key: string, range: Range) => void;
  addCustomMarker: (m: Omit<CustomMarker, 'key' | 'panelID'>) => string;
  removeCustomMarker: (key: string) => void;
  upsertMed: (m: Omit<Med, 'id'> & { id?: string }) => void;
  deleteMed: (id: string) => void;
  upsertCondition: (c: Omit<Condition, 'id'> & { id?: string }) => void;
  deleteCondition: (id: string) => void;
  addTopic: (profileID: string, text: string) => void;
  deleteTopic: (id: string) => void;
  toggleChecked: (id: string) => void;
}
