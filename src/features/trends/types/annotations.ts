export interface ChartNote {
  id: string;
  profileID: string;
  /** YYYY-MM-DD */
  date: string;
  label: string;
}

export interface AnnotationsState {
  notes: ChartNote[];
  addNote: (profileID: string, date: string, label: string) => void;
  removeNote: (id: string) => void;
}
