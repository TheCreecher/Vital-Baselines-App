import { View } from 'react-native';

import { Chip } from '@/components/chip';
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

/** Today / Yesterday shortcuts beside a date picker. */
export function DayChips({ value, onPick }: DayChipsProps) {
  const key = dayKey(value);
  return (
    <View className="flex-row gap-2">
      <Chip label="Today" tone="mint" selected={key === dayKey(new Date())} onPress={() => onPick(offset(0))} />
      <Chip label="Yesterday" tone="mint" selected={key === dayKey(offset(-1))} onPress={() => onPick(offset(-1))} />
    </View>
  );
}
