import type { JournalSlot } from '@/features/mind/types/mind';

export const SLOTS: { id: JournalSlot; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'midday', label: 'Midday' },
  { id: 'evening', label: 'Evening' },
  { id: 'night', label: 'Night' },
  { id: 'shift', label: 'Shift / Trigger' },
  { id: 'anytime', label: 'Anytime' },
];

export const SLOT_LABEL = Object.fromEntries(SLOTS.map((s) => [s.id, s.label])) as Record<JournalSlot, string>;

export const STARTER_CONDITION_TAGS = ['Anxiety', 'Depression', 'ADHD', 'Autism', 'PTSD', 'Bipolar', 'OCD', 'DID', 'DMDD', 'Schizophrenia', 'Insomnia', 'Panic', 'Grief', 'Burnout'];

export const JOURNAL_TAGS = ['Trigger', 'Craving', 'Poor sleep', 'Conflict', 'Work stress', 'Win'];

/** Slot that fits the clock: 5–11 morning, 11–16 midday, 16–21 evening, else night. */
export function slotForNow(now = new Date()): JournalSlot {
  const h = now.getHours();
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 16) return 'midday';
  if (h >= 16 && h < 21) return 'evening';
  return 'night';
}
