import type { DoseMark } from '@/features/doses/types/doses';
import type { LabsState } from '@/features/labs/types/labs';
import type { CustomField, LogEntry } from '@/features/log/types/log';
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
  /** Custom metrics, so the mental section can list ones filed under mind. */
  customFields?: CustomField[];
  meals: Meal[];
  labs: Pick<LabsState, 'results' | 'ranges' | 'customMarkers' | 'meds' | 'conditions' | 'topics'>;
  /** Saved Trends chart notes, all profiles; the report filters by profile and calendar day. */
  notes?: ChartNote[];
  /** Journal and condition tags for the mental section. Journal lines carry slot labels; tags are each profile's active condition tags. */
  mind?: MindReport;
  /** Doctor prep from Labs: topics ticked as raised, and the free-text visit notes. */
  prep?: { checkedTopics: Record<string, boolean>; prepNotes: Record<string, string> };
  /** Print journal entry text in the mental section, not just counts. */
  includeJournalText?: boolean;
  /** Dose dot marks, all profiles; tallies are filtered per med. */
  doses?: DoseMark[];
}

export interface MindJournalLine {
  profileID: string;
  date: string;
  slot: string;
  text: string;
  tags: string[];
}

export interface MindReport {
  journal: MindJournalLine[];
  tags: { profileID: string; label: string }[];
}
