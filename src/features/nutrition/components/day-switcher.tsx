import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { DayChips } from '@/features/nutrition/components/day-chips';
import { shiftDay } from '@/features/nutrition/hooks/use-nutrition-screen';
import { dayKey, fmtDate } from '@/lib/dates';

type DaySwitcherProps = {
  day: Date;
  isToday: boolean;
  onChange: (d: Date) => void;
};

const label = (day: Date, isToday: boolean) => {
  if (isToday) return 'Today';
  if (dayKey(day) === dayKey(shiftDay(new Date(), -1))) return 'Yesterday';
  return fmtDate(day);
};

/** Step through days on Nutrition. Totals, slots and new meals follow the day shown. */
export function DaySwitcher({ day, isToday, onChange }: DaySwitcherProps) {
  return (
    <Card compact className="flex-row items-center gap-2 px-3">
      <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => onChange(shiftDay(day, -1))} className="size-9 items-center justify-center rounded-full bg-inset">
        <Icon name="arrow-left" size={20} color={Palette.text} />
      </Pressable>
      <View className="flex-1 items-center">
        <Text className="text-base font-semibold text-foreground">{label(day, isToday)}</Text>
        {isToday ? null : <Text className="text-xs text-amber">Editing a past day</Text>}
      </View>
      <DayChips value={day} onPick={onChange} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next day"
        accessibilityState={{ disabled: isToday }}
        isDisabled={isToday}
        onPress={() => onChange(shiftDay(day, 1))}
        className={isToday ? 'size-9 items-center justify-center rounded-full bg-inset opacity-40' : 'size-9 items-center justify-center rounded-full bg-inset'}>
        <Icon name="arrow-right" size={20} color={Palette.text} />
      </Pressable>
    </Card>
  );
}
