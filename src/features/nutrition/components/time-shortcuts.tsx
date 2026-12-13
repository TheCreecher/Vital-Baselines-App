import { View } from 'react-native';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { dayKey } from '@/lib/dates';

type TimeShortcutsProps = {
  label: string;
  value: Date;
  onChange: (d: Date) => void;
};

/** A date and time with one-tap Today and Yesterday. Yesterday keeps the chosen clock time. */
export function TimeShortcuts({ label, value, onChange }: TimeShortcutsProps) {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isToday = dayKey(value) === dayKey(now);
  const isYesterday = dayKey(value) === dayKey(yesterday);

  const pickYesterday = () => {
    const d = new Date(yesterday);
    d.setHours(value.getHours(), value.getMinutes(), 0, 0);
    onChange(d);
  };

  return (
    <View className="gap-2">
      <DateField label={label} mode="datetime" value={value} onChange={onChange} maximumDate={new Date()} />
      <View className="flex-row gap-2">
        <Chip label="Today, now" tone="indigo" selected={isToday} onPress={() => onChange(new Date())} />
        <Chip label="Yesterday" tone="indigo" selected={isYesterday} onPress={pickYesterday} />
      </View>
    </View>
  );
}
