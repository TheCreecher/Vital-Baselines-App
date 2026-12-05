import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { fmtDate, fmtTime } from '@/lib/dates';
import { cn } from '@/lib/cn';

type DateFieldProps = {
  label?: string;
  value: Date;
  onChange: (d: Date) => void;
  mode?: 'date' | 'time' | 'datetime';
  maximumDate?: Date;
  className?: string;
};

/** Date / time picker: compact native picker on iOS, the system dialog on Android. */
export function DateField({ label, value, onChange, mode = 'date', maximumDate, className }: DateFieldProps) {
  const text = mode === 'time' ? fmtTime(value) : mode === 'datetime' ? `${fmtDate(value)} · ${fmtTime(value)}` : fmtDate(value);
  const openAndroid = () => {
    const first = mode === 'time' ? 'time' : 'date';
    DateTimePickerAndroid.open({
      value,
      mode: first,
      maximumDate,
      onChange: (e, d) => {
        if (e.type !== 'set' || !d) return;
        if (mode !== 'datetime') {
          onChange(d);
          return;
        }
        DateTimePickerAndroid.open({
          value: d,
          mode: 'time',
          onChange: (e2, t) => {
            if (e2.type !== 'set' || !t) return;
            onChange(t);
          },
        });
      },
    });
  };
  return (
    <View className={cn('gap-1', className)}>
      {label ? <Text className="text-xs text-muted">{label}</Text> : null}
      {Platform.OS === 'ios' ? (
        <View className="flex-row items-center gap-2 rounded-xl border border-field-border bg-field px-3 py-1.5">
          <Icon name="calendar-month-outline" size={16} />
          <DateTimePicker
            value={value}
            mode={mode}
            display="compact"
            themeVariant="dark"
            accentColor={Palette.mint}
            maximumDate={maximumDate}
            onChange={(_, d) => {
              if (d) onChange(d);
            }}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label ?? 'Pick date'}
          onPress={openAndroid}
          className="flex-row items-center gap-2 rounded-xl border border-field-border bg-field px-3 py-2.5">
          <Icon name="calendar-month-outline" size={16} />
          <Text className="text-sm text-foreground">{text}</Text>
        </Pressable>
      )}
    </View>
  );
}
