import type { LabsState } from '@/features/labs/types/labs';
import type { LogEntry } from '@/features/log/types/log';
import type { Meal } from '@/features/nutrition/types/nutrition';
import type { ReportSection } from '@/features/prefs/store/prefs-store';
import type { Profile } from '@/features/profile/types/profile';

export type RangePreset = '7' | '30' | 'all' | 'custom';

export interface ReportInput {
  profile: Profile;
  appName?: string;
  start: Date;
  end: Date;
  sections: Record<ReportSection, boolean>;
  entries: LogEntry[];
  meals: Meal[];
  labs: Pick<LabsState, 'results' | 'ranges' | 'customMarkers' | 'meds' | 'conditions' | 'topics'>;
}
