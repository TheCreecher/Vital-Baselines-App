import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { markState } from '@/features/doses/store/doses-store';
import { useMarks } from '@/hooks/use-history';
import { medOnDay, scheduledSlots } from '@/features/doses/utils/cycle';
import { DoseDots } from '@/features/doses/components/dose-dots';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { fmtDate, localTime } from '@/lib/dates';

interface DoseCardProps {
  profileID: string;
  /** Calendar day the dots mark (YYYY-MM-DD). */
  day: string;
  today: string;
  /** Dashboard shows "Today's doses"; Log names the session day. */
  title?: string;
}

/** Dose dots for every scheduled medication or supplement active on `day`. Days after today are read-only. */
export function DoseCard({ profileID, day, today, title }: DoseCardProps) {
  const meds = useLabsStore((s) => s.meds);
  const marks = useMarks(day);
  const own = meds.filter((m) => m.profileID === profileID && m.kind !== 'therapy' && medOnDay(m, day));
  if (own.length === 0) return null;
  const scheduled = own.filter((m) => scheduledSlots(m).length > 0);
  const future = day > today;
  const total = scheduled.reduce((n, m) => n + scheduledSlots(m).length, 0);
  const marked = scheduled.reduce((n, m) => n + scheduledSlots(m).filter((slot) => markState(marks, m.id, day, slot) !== 'unmarked').length, 0);
  const heading = title ?? (day === today ? "Today's doses" : `Doses · ${fmtDate(localTime(day))}`);
  return (
    <Card compact>
      <View className="gap-2">
        <View className="flex-row items-center gap-2">
          <IconBadge icon="pill" tint="violet" size="sm" />
          <Text className="flex-1 text-sm font-semibold text-foreground">{heading}</Text>
          {total > 0 ? (
            <Text className="text-xs text-muted">
              {marked} of {total} marked
            </Text>
          ) : null}
        </View>
        {scheduled.length === 0 ? (
          <Text className="text-xs text-muted">Add a dose schedule to a medication or supplement on Medical to mark each dose here.</Text>
        ) : null}
        {future ? <Text className="text-xs text-muted">This day hasn&apos;t happened yet, so its doses can&apos;t be marked.</Text> : null}
        {scheduled.map((m) => (
          <View key={m.id} className="flex-row items-center gap-3 border-t border-border pt-2">
            <View className="flex-1">
              <Text className="text-sm font-medium text-foreground">{m.name}</Text>
              {m.dose ? <Text className="text-xs text-lavender">{m.dose}</Text> : null}
            </View>
            <DoseDots med={m} day={day} readOnly={future} />
          </View>
        ))}
        {scheduled.length > 0 && !future ? <Text className="text-xs text-dim">Tap a dot: taken, then combined (if allowed), missed, not marked.</Text> : null}
      </View>
    </Card>
  );
}
