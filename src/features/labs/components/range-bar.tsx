import { View } from 'react-native';

import type { Range } from '@/features/labs/types/labs';
import { rangePosition } from '@/features/labs/utils/lab-display';
import { cn } from '@/lib/cn';

/** Track with the normal band and a dot where the value sits. */
export function RangeBar({ value, range, status }: { value: number; range: Range; status?: string }) {
  const pos = rangePosition(value, range);
  const bandL = range.low !== undefined ? rangePosition(range.low, range) : 0;
  const bandR = range.high !== undefined ? rangePosition(range.high, range) : 1;
  return (
    <View className="h-3 justify-center">
      <View className="h-1.5 rounded-full bg-inset" />
      <View className="absolute h-1.5 rounded-full bg-indigo/40" style={{ left: `${bandL * 100}%`, width: `${(bandR - bandL) * 100}%` }} />
      <View
        className={cn('absolute size-3 rounded-full', status === 'Within Range' ? 'bg-mint' : 'bg-rose')}
        style={{ left: `${pos * 100}%`, transform: [{ translateX: -6 }] }}
      />
    </View>
  );
}
