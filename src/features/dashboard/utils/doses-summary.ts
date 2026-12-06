import type { DoseSummary } from '@/features/dashboard/types/dashboard';
import type { ResolvedRange } from '@/features/dashboard/types/range';
import type { DoseMark, DoseTally } from '@/features/doses/types/doses';
import { scheduledSlots, tallyDoses } from '@/features/doses/utils/cycle';
import type { Med } from '@/features/labs/types/labs';
import { dayKey, localTime } from '@/lib/dates';

/** Dose marks for every scheduled med of the profile, added up over the range (each med clipped to its own dates and to today). */
export function dosesSummary(meds: Med[], marks: DoseMark[], profileID: string, r: ResolvedRange, today: string): DoseSummary | null {
  const scheduled = meds.filter((m) => m.profileID === profileID && scheduledSlots(m).length > 0);
  if (scheduled.length === 0) return null;
  const earliest = scheduled.map((m) => dayKey(localTime(m.startDate))).sort()[0];
  const first = Number.isFinite(r.start) ? dayKey(r.start) : earliest;
  const last = dayKey(r.end);
  const tally: DoseTally = { scheduled: 0, taken: 0, combined: 0, missed: 0, unmarked: 0 };
  for (const m of scheduled) {
    const t = tallyDoses(m, marks, first, last, today);
    tally.scheduled += t.scheduled;
    tally.taken += t.taken;
    tally.combined += t.combined;
    tally.missed += t.missed;
    tally.unmarked += t.unmarked;
  }
  return { meds: scheduled.length, tally };
}
