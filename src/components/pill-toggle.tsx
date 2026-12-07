import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { cn } from '@/lib/cn';

type PillToggleProps<T extends string> = {
  values: readonly T[];
  labels?: readonly string[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
  /** Stretch segments to fill the row. */
  fill?: boolean;
};

/** The design's compact two-or-three-way pill (Core/Expanded, Recent/Trends/All, Active/All). */
export function PillToggle<T extends string>({ values, labels, value, onChange, size = 'sm', fill }: PillToggleProps<T>) {
  return (
    <View className={cn('flex-row rounded-full border border-dim bg-inset p-0.5', fill ? 'flex-1' : null)}>
      {values.map((v, i) => {
        const on = v === value;
        return (
          <Pressable
            key={v}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(v)}
            className={cn(
              'rounded-full items-center justify-center',
              size === 'sm' ? 'px-2.5 py-1' : fill ? 'px-2 py-1.5' : 'px-4 py-1.5',
              fill ? 'flex-1' : null,
              on ? 'bg-segment' : null,
            )}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              className={cn(size === 'sm' ? 'text-xs' : 'text-sm', on ? 'font-bold text-segment-foreground' : 'font-medium text-foreground')}>
              {labels?.[i] ?? v}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
