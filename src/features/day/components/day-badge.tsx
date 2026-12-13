import { Text, View } from 'react-native';

import { fmtDate, localTime } from '@/lib/dates';

type DayBadgeProps = {
  dayKey: string;
  today: string;
};

/** Amber for a past day, sky for a planned one; nothing on today. Shown on the bar and in every entry sheet. */
export function DayBadge({ dayKey, today }: DayBadgeProps) {
  if (dayKey === today) return null;
  const past = dayKey < today;
  const label = `${past ? 'Past day' : 'Planned day'}: ${fmtDate(localTime(dayKey))}`;
  return (
    <View accessibilityLabel={label} className={past ? 'self-start rounded-full bg-amber/15 px-3 py-1' : 'self-start rounded-full bg-sky/15 px-3 py-1'}>
      <Text className={past ? 'text-xs font-semibold text-amber' : 'text-xs font-semibold text-sky'}>{label}</Text>
    </View>
  );
}
