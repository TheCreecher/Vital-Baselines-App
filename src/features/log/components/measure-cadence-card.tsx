import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import { useLogStore } from '@/features/log/store/log-store';
import type { LogEntry } from '@/features/log/types/log';
import { measureDue } from '@/features/log/utils/cadence';
import { cn } from '@/lib/cn';
import { fmtDate } from '@/lib/dates';

/** Cadence badge for full-body measurements: Monthly or Bi-Annual, last measured and when the next set is due. */
export function MeasureCadenceCard({ entries, profileID, now }: { entries: LogEntry[]; profileID: string; now: number }) {
  const cadence = useLogStore((s) => s.measureCadence[profileID] ?? 'monthly');
  const setCadence = useLogStore((s) => s.setMeasureCadence);
  const due = measureDue(entries, cadence, now);
  const tone = due.state === 'overdue' ? 'bg-rose/20 text-rose' : due.state === 'soon' ? 'bg-amber/20 text-amber' : due.state === 'never' ? 'bg-inset text-muted' : 'bg-mint/20 text-mint';
  const [bg, fg] = tone.split(' ');

  return (
    <Card compact className="gap-2 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="calendar-check" tint="mint" />
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-semibold text-foreground">Measurement cadence</Text>
          <Text className="text-xs text-muted" numberOfLines={1}>
            {due.last ? `Last full set ${fmtDate(due.last)} · next ${fmtDate(due.next ?? now)}` : 'No full-body set logged yet'}
          </Text>
        </View>
        <View className={cn('rounded-full px-2.5 py-1', bg)}>
          <Text className={cn('text-xs font-semibold', fg)}>{due.label}</Text>
        </View>
      </View>
      <PillToggle values={['monthly', 'biannual'] as const} labels={['Monthly', 'Bi-Annual']} value={cadence} onChange={(c) => setCadence(profileID, c)} fill />
    </Card>
  );
}
