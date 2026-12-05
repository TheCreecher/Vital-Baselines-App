export type Sex = 'male' | 'female' | 'custom';

export type UnitKind = 'weight' | 'length' | 'fluid' | 'glucose' | 'cholesterol' | 'triglycerides';

export interface Units {
  weight: 'lb' | 'kg';
  length: 'in' | 'cm';
  fluid: 'oz' | 'ml' | 'l';
  glucose: 'mgdl' | 'mmol';
}

export interface Profile {
  id: string;
  name: string;
  sex: Sex;
  units: Units;
  createdAt: string;
}

export interface ProfilesState {
  profiles: Profile[];
  activeProfileID: string;
  seeded: boolean;
  setActive: (id: string) => void;
  addProfile: (name: string, sex: Sex, units?: Units) => string;
  updateProfile: (id: string, patch: Partial<Omit<Profile, 'id'>>) => void;
  deleteProfile: (id: string) => void;
  setUnit: <K extends keyof Units>(key: K, value: Units[K]) => void;
  markSeeded: () => void;
}
