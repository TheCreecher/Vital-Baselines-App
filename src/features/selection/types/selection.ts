export interface SelectionState {
  /** Profile id → enabled keys. Missing means the profile predates the picker: show everything. */
  byProfile: Record<string, string[]>;
  setKeys: (profileID: string, keys: string[]) => void;
  setMany: (profileID: string, keys: string[], on: boolean) => void;
  toggle: (profileID: string, key: string) => void;
  /** Turns keys on only for profiles that already have a selection. */
  enable: (profileID: string, keys: string[]) => void;
}

export interface PickItem {
  key: string;
  label: string;
}

export type PickGroup = 'Daily' | 'Periodic' | 'Exams & Labs' | 'Nutrition';
