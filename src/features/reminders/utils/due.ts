import type { IconName } from '@/components/icon-badge';
import type { DueStatus, Reminder, ReminderKind } from '@/features/reminders/types/reminders';
import { MS, addDays, daysBetween } from '@/lib/dates';

export const SOON_DAYS = 3;

export const KIND_LABEL: Record<ReminderKind, string> = {
  appointment: 'Appointment',
  refill: 'Refill',
  lab_retake: 'Lab retake',
  prep: 'Visit prep',
  referral: 'Referral',
};

export const KIND_ICON: Record<ReminderKind, IconName> = {
  appointment: 'calendar-account-outline',
  refill: 'pill',
  lab_retake: 'flask-outline',
  prep: 'clipboard-text-outline',
  referral: 'account-arrow-right-outline',
};

/** Overdue once its due time has passed; due soon within the next three days. */
export function dueStatus(r: Reminder, now: number): DueStatus {
  if (r.doneAt) return 'done';
  const at = new Date(r.dueAt).getTime();
  if (at < now) return 'overdue';
  if (at - now <= SOON_DAYS * MS.day) return 'soon';
  return 'upcoming';
}

/** "Overdue 2 d", "Due today", "Due in 3 d", "Due Mar 4, 2027". */
export function dueLabel(r: Reminder, now: number): string {
  if (r.doneAt) return 'Done';
  const days = daysBetween(new Date(now), r.dueAt);
  if (days < 0) return `Overdue ${-days} d`;
  if (days === 0) return new Date(r.dueAt).getTime() < now ? 'Overdue today' : 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days <= 14) return `Due in ${days} d`;
  return `Due ${new Date(r.dueAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

/** Next due date for a repeating reminder, stepped past now so a long-missed one doesn't stay overdue. */
export function nextDue(r: Reminder, now: number): string {
  const step = r.repeatDays ?? 0;
  if (step <= 0) return r.dueAt;
  let next = addDays(r.dueAt, step);
  while (next.getTime() < now) next = addDays(next, step);
  return next.toISOString();
}

export function openSorted(list: Reminder[]): Reminder[] {
  return list.filter((r) => !r.doneAt).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}
