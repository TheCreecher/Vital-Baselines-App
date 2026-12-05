import { View } from 'react-native';

import { cn } from '@/lib/cn';

export type BarTone = 'mint' | 'violet' | 'sky' | 'amber' | 'rose' | 'indigo';

const FILL: Record<BarTone, string> = {
  mint: 'bg-mint',
  violet: 'bg-violet',
  sky: 'bg-sky',
  amber: 'bg-amber',
  rose: 'bg-rose',
  indigo: 'bg-indigo',
};

/** Thin rounded progress track. value is 0–1 and clamps. */
export function ProgressBar({ value, tone = 'mint', className }: { value: number; tone?: BarTone; className?: string }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View className={cn('h-1.5 overflow-hidden rounded-full bg-inset', className)}>
      <View className={cn('h-full rounded-full', FILL[tone])} style={{ width: `${pct * 100}%` }} />
    </View>
  );
}
