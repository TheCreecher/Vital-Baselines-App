import { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { IconBadge } from '@/components/icon-badge';
import { fadeIn, timing } from '@/lib/motion';

type WaterGaugeProps = {
  /** 0 or more; 1 is the target. */
  ratio: number;
  water: string;
  target: string;
  total: string;
  count: number;
};

/**
 * Water-based fluid against the day's target. The fill draws in to each new level; crossing the
 * target shows "Target reached" once, with a success haptic.
 */
export function WaterGauge({ ratio, water, target, total, count }: WaterGaugeProps) {
  const fill = useSharedValue(0);
  const prev = useRef<number | null>(null);
  const reached = ratio >= 1;

  useEffect(() => {
    fill.set(withTiming(Math.min(1, Math.max(0, ratio)), timing.draw));
    if (prev.current !== null && prev.current < 1 && ratio >= 1) Presets.System.notificationSuccess();
    prev.current = ratio;
  }, [ratio, fill]);

  const bar = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));

  return (
    <View className="gap-2">
      <View className="flex-row items-end justify-between gap-2">
        <View className="flex-1 gap-0.5">
          <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">Water and water-based</Text>
          <View className="flex-row items-baseline gap-1.5">
            <Text className="text-2xl font-bold text-foreground">{water}</Text>
            <Text className="text-sm text-muted">of {target}</Text>
          </View>
        </View>
        {reached ? (
          <Animated.View entering={fadeIn} className="flex-row items-center gap-1.5 rounded-full bg-inset px-2.5 py-1">
            <IconBadge icon="check" tint="sky" size="sm" />
            <Text className="text-xs font-semibold text-foreground">Target reached</Text>
          </Animated.View>
        ) : null}
      </View>
      <View className="h-2.5 overflow-hidden rounded-full bg-inset">
        <Animated.View className="h-full rounded-full bg-sky" style={bar} />
      </View>
      <View className="flex-row items-center justify-between">
        <Text className="text-sm text-foreground">Total fluid, all drinks</Text>
        <Text className="text-sm text-muted">
          {total} · {count} {count === 1 ? 'drink' : 'drinks'}
        </Text>
      </View>
    </View>
  );
}
