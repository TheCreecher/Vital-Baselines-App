import type { PanelID } from '@/features/labs/types/labs';

export type ReminderKind = 'appointment' | 'refill' | 'lab_retake' | 'prep' | 'referral';

export interface Reminder {
  id: string;
  profileID: string;
  kind: ReminderKind;
  title: string;
  /** ISO date-time the reminder is due. */
  dueAt: string;
  /** Repeat every N days. Marking it done moves it forward instead of closing it. */
  repeatDays?: number;
  clinicianID?: string;
  medID?: string;
  panelID?: PanelID;
  note?: string;
  doneAt?: string;
  createdAt: string;
}

export type ReminderDraft = Omit<Reminder, 'id' | 'createdAt' | 'doneAt'>;

export type DueStatus = 'overdue' | 'soon' | 'upcoming' | 'done';

export interface RemindersState {
  reminders: Reminder[];
  addReminder: (r: ReminderDraft) => string;
  updateReminder: (id: string, patch: Partial<ReminderDraft>) => void;
  deleteReminder: (id: string) => void;
  /** Close a one-time reminder, or move a repeating one to its next due date. */
  markDone: (id: string) => void;
  reopen: (id: string) => void;
  unlinkClinician: (clinicianID: string) => void;
  purgeProfile: (profileID: string) => void;
  keepProfiles: (profileIDs: string[]) => void;
}
