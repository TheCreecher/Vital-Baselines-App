import type { UnitKind } from '@/features/profile/types/profile';

export type PanelID = 'cmp' | 'lipid' | 'a1c' | 'cbc' | 'thyroid' | 'metabolic' | 'vitamins' | 'hormones' | 'custom';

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
}

export interface PanelDef {
  id: PanelID;
  title: string;
  short: string;
  tier: 'core' | 'expanded';
  keyMarker: string;
}

export interface LabResult {
  id: string;
  profileID: string;
  panelID: PanelID;
  date: string;
  fastingHours?: number;
  values: Record<string, number>;
}

export interface CustomMarker extends MarkerDef {
  profileID: string;
}

export interface Range {
  low?: number;
  high?: number;
}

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
}

export interface Condition {
  id: string;
  profileID: string;
  name: string;
  diagnosedAt: string;
  resolvedAt?: string;
  tone: 'rose' | 'violet' | 'mint' | 'amber';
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
  setPrepNotes: (profileID: string, text: string) => void;
  addResult: (r: Omit<LabResult, 'id'>) => void;
  deleteResult: (id: string) => void;
  setRange: (profileID: string, key: string, range: Range) => void;
  addCustomMarker: (m: Omit<CustomMarker, 'key' | 'panelID'>) => void;
  removeCustomMarker: (key: string) => void;
  upsertMed: (m: Omit<Med, 'id'> & { id?: string }) => void;
  deleteMed: (id: string) => void;
  upsertCondition: (c: Omit<Condition, 'id'> & { id?: string }) => void;
  deleteCondition: (id: string) => void;
  addTopic: (profileID: string, text: string) => void;
  deleteTopic: (id: string) => void;
  toggleChecked: (id: string) => void;
}
