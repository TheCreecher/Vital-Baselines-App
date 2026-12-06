export type DoseState = 'unmarked' | 'taken' | 'combined' | 'missed';

/** One marked dose. Unmarked slots have no row. `day` is the local calendar day (YYYY-MM-DD). */
export interface DoseMark {
  medID: string;
  profileID: string;
  day: string;
  slot: string;
  state: Exclude<DoseState, 'unmarked'>;
  /** When the mark was last changed. */
  at: string;
}

export interface DosesState {
  marks: DoseMark[];
  setMark: (m: { medID: string; profileID: string; day: string; slot: string; state: DoseState }) => void;
  clearMed: (medID: string) => void;
  clearProfile: (profileID: string) => void;
}

export interface DoseTally {
  scheduled: number;
  taken: number;
  combined: number;
  missed: number;
  unmarked: number;
}
