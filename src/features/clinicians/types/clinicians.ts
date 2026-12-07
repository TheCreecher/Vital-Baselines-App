export type VisitMode = 'in_person' | 'virtual' | 'both';

export interface Clinician {
  id: string;
  profileID: string;
  name: string;
  location?: string;
  mode: VisitMode;
  /** Open text. Suggestions are offered, never enforced. */
  specialization?: string;
  /** When the person started seeing this clinician (ISO date). */
  startedAt?: string;
  note?: string;
  createdAt: string;
}

export type ClinicianDraft = Omit<Clinician, 'id' | 'createdAt'>;

export interface CliniciansState {
  clinicians: Clinician[];
  addClinician: (c: ClinicianDraft) => string;
  updateClinician: (id: string, patch: Partial<ClinicianDraft>) => void;
  deleteClinician: (id: string) => void;
  purgeProfile: (profileID: string) => void;
  /** Drop rows whose profile no longer exists (after a restore). */
  keepProfiles: (profileIDs: string[]) => void;
}
