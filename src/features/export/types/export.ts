import type { LabsState } from '@/features/labs/types/labs';
import type { LogEntry } from '@/features/log/types/log';
import type { Meal } from '@/features/nutrition/types/nutrition';
import type { ReportSection } from '@/features/prefs/store/prefs-store';
import type { Profile } from '@/features/profile/types/profile';
import type { ChartNote } from '@/features/trends/types/annotations';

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
  /** Saved Trends chart notes, all profiles; the report filters by profile and calendar day. */
  notes?: ChartNote[];
  /** Journal and condition tags for the mental section. Empty until the journal ships. */
  mind?: MindReport;
  /** Doctor prep from Labs: topics ticked as raised, and the free-text visit notes. */
  prep?: { checkedTopics: Record<string, boolean>; prepNotes: Record<string, string> };
  /** Print journal entry text in the mental section, not just counts. */
  includeJournalText?: boolean;
}

export interface MindJournalLine {
  profileID: string;
  date: string;
  slot: string;
  text: string;
}

export interface MindReport {
  journal: MindJournalLine[];
  tags: { profileID: string; label: string }[];
}
