export interface OuraDay {
  profileID: string;
  /** YYYY-MM-DD, the night or day Oura assigns the data to. */
  date: string;
  sleepHours?: number;
  deepHours?: number;
  remHours?: number;
  lightHours?: number;
  awakeHours?: number;
  hrv?: number;
  sleepScore?: number;
  readiness?: number;
  steps?: number;
  activeCalories?: number;
}

export type OuraMetric = Exclude<keyof OuraDay, 'profileID' | 'date'>;

export interface OuraImport {
  at: string;
  files: number;
  days: number;
  sample?: boolean;
}

export interface WearablesState {
  days: OuraDay[];
  imports: Record<string, OuraImport>;
  seeded: boolean;
  importDays: (profileID: string, days: Omit<OuraDay, 'profileID'>[], files: number) => number;
  clearOura: (profileID: string) => void;
  seedSample: (profileID: string, days: Omit<OuraDay, 'profileID'>[]) => void;
}
