import { ScrollView, Text, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Pressable } from '@/components/pressable';
import type { CustomRange, RangeID } from '@/features/dashboard/types/range';
import { RANGE_IDS } from '@/features/dashboard/utils/range';
import { cn } from '@/lib/cn';
import { dayKey, localTime } from '@/lib/dates';

interface RangePickerProps {
  value: RangeID;
  onChange: (id: RangeID) => void;
  custom: CustomRange;
  onCustomChange: (c: CustomRange) => void;
  /** One-line summary of the resolved bounds, shown under the pills. */
  caption?: string;
}

/** Date-range pills shared by Dashboard and Charts; Custom adds From / To day pickers. */
export function RangePicker({ value, onChange, custom, onCustomChange, caption }: RangePickerProps) {
  const today = new Date();
  return (
    <View className="gap-2">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-3" contentContainerClassName="gap-1.5 px-3">
        {RANGE_IDS.map((r) => (
          <Pressable
            key={r}
            accessibilityRole="button"
            accessibilityLabel={`Range ${r}`}
            accessibilityState={{ selected: value === r }}
            onPress={() => onChange(r)}
            className={cn('items-center rounded-full px-3.5 py-2', value === r ? 'bg-accent' : 'bg-surface')}>
            <Text className={cn('text-sm font-semibold', value === r ? 'text-on-accent' : 'text-lavender')}>{r}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {value === 'Custom' ? (
        <View className="flex-row gap-2">
          <DateField
            label="From"
            className="flex-1"
            value={new Date(localTime(custom.from))}
            maximumDate={today}
            onChange={(d) => onCustomChange({ ...custom, from: dayKey(d) })}
          />
          <DateField
            label="To"
            className="flex-1"
            value={new Date(localTime(custom.to))}
            maximumDate={today}
            onChange={(d) => onCustomChange({ ...custom, to: dayKey(d) })}
          />
        </View>
      ) : null}
      {caption ? <Text className="px-1 text-xs text-muted">{caption}</Text> : null}
    </View>
  );
}
