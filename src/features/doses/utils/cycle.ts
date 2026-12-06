import type { DoseMark, DoseState, DoseTally } from '@/features/doses/types/doses';
import type { Med } from '@/features/labs/types/labs';
import { dayKey, daysBetween, localTime } from '@/lib/dates';

/** unmarked → taken → combined (only when the med allows it) → missed → unmarked. */
export function nextDoseState(state: DoseState, allowCombined: boolean): DoseState {
  if (state === 'unmarked') return 'taken';
  if (state === 'taken') return allowCombined ? 'combined' : 'missed';
  if (state === 'combined') return 'missed';
  return 'unmarked';
}

export const DOSE_LABEL: Record<DoseState, string> = { unmarked: 'Not marked', taken: 'Taken', combined: 'Combined', missed: 'Missed' };

export const SLOT_PRESETS: { id: string; label: string; slots: string[] }[] = [
  { id: '1x', label: '1× daily', slots: ['Daily'] },
  { id: '2x', label: '2× AM / PM', slots: ['AM', 'PM'] },
  { id: '3x', label: '3× daily', slots: ['Morning', 'Midday', 'Evening'] },
];

/** Slot names from a comma-separated list: trimmed, blanks and repeats dropped, at most 6. */
export function parseSlots(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(',')) {
    const s = raw.trim();
    if (s && !out.includes(s)) out.push(s);
  }
  return out.slice(0, 6);
}

export const scheduledSlots = (med: Med): string[] => (med.kind === 'therapy' ? [] : (med.schedule?.slots ?? []));

/** True when the med's start / stop dates cover this calendar day. */
export function medOnDay(med: Med, day: string): boolean {
  const start = dayKey(localTime(med.startDate));
  if (day < start) return false;
  if (!med.stopDate) return true;
  return day <= dayKey(localTime(med.stopDate));
}

/**
 * Scheduled vs marked doses for one med over [first, last] calendar days, clipped to its own start
 * and stop dates and to `today` (future days are not scheduled yet). Plain counts, no judgement.
 */
export function tallyDoses(med: Med, marks: DoseMark[], first: string, last: string, today: string): DoseTally {
  const slots = scheduledSlots(med);
  const tally: DoseTally = { scheduled: 0, taken: 0, combined: 0, missed: 0, unmarked: 0 };
  if (slots.length === 0) return tally;
  const startDay = dayKey(localTime(med.startDate));
  const stopDay = med.stopDate ? dayKey(localTime(med.stopDate)) : today;
  const from = [first, startDay].sort()[1];
  const to = [last, stopDay, today].sort()[0];
  if (from > to) return tally;
  const own = marks.filter((m) => m.medID === med.id && m.day >= from && m.day <= to && slots.includes(m.slot));
  tally.scheduled = (daysBetween(new Date(localTime(from)), new Date(localTime(to))) + 1) * slots.length;
  for (const m of own) tally[m.state] += 1;
  tally.unmarked = Math.max(0, tally.scheduled - tally.taken - tally.combined - tally.missed);
  return tally;
}

/** "Taken N of M scheduled doses (X combined, Y missed, Z unmarked)". */
export function tallyLine(t: DoseTally): string {
  return `Taken ${t.taken} of ${t.scheduled} scheduled doses (${t.combined} combined, ${t.missed} missed, ${t.unmarked} unmarked)`;
}
