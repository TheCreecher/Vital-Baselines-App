import { View } from 'react-native';

import { Chip } from '@/components/chip';
import { DayBadge } from '@/features/day/components/day-badge';
import { dayKey } from '@/lib/dates';

type DayChipsProps = {
  value: Date;
  /** Called with the chosen day; the caller keeps the time of day it wants. */
  onPick: (day: Date) => void;
};

const offset = (by: number) => {
  const d = new Date();
  d.setDate(d.getDate() + by);
  return d;
};

/** Today / Yesterday / 2 days ago beside a date picker, with the past-day badge for any earlier date. */
export function DayChips({ value, onPick }: DayChipsProps) {
  const key = dayKey(value);
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-2">
        <Chip label="Today" tone="mint" selected={key === dayKey(new Date())} onPress={() => onPick(offset(0))} />
        <Chip label="Yesterday" tone="mint" selected={key === dayKey(offset(-1))} onPress={() => onPick(offset(-1))} />
        <Chip label="2 days ago" tone="mint" selected={key === dayKey(offset(-2))} onPress={() => onPick(offset(-2))} />
      </View>
      <DayBadge dayKey={key} today={dayKey(new Date())} />
    </View>
  );
}
