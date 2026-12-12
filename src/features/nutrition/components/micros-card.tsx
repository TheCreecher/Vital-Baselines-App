import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { type BarTone } from '@/components/progress-bar';
import { Palette } from '@/constants/theme';
import { GoalBar } from '@/features/nutrition/components/goal-bar';
import { useMetricTiers } from '@/features/nutrition/hooks/use-metric-tiers';
import type { NetCarbRule, Nutrients, Targets } from '@/features/nutrition/types/nutrition';
import { goalOf } from '@/features/nutrition/utils/ceilings';
import { metricValue } from '@/features/nutrition/utils/metric-value';
import { fadeIn } from '@/lib/motion';

const TONES: BarTone[] = ['mint', 'violet', 'sky', 'amber'];
const COLLAPSED = 8;

type MicrosCardProps = {
  total: Nutrients;
  targets: Targets;
  rule: NetCarbRule;
  onEdit: () => void;
};

/** Secondary metrics for the day. Primary ones sit on the targets card. */
export function MicrosCard({ total, targets, rule, onEdit }: MicrosCardProps) {
  const [open, setOpen] = useState(false);
  const tiers = useMetricTiers();
  const all = tiers.secondary;
  const list = open ? all : all.slice(0, COLLAPSED);
  const header = (
    <View className="flex-row items-center gap-2.5">
      <Icon name="leaf" size={24} color={Palette.mint} />
      <View className="flex-1">
        <Text className="text-base font-semibold text-foreground">Secondary metrics</Text>
        <Text className="text-xs text-lavender">{all.length > 0 ? `${all.length} tracked · vitamins, minerals, fats, sugars` : 'None set to Secondary. Logged values are kept.'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit metrics" onPress={onEdit} className="rounded-full bg-inset px-3 py-1.5">
        <Text className="text-xs font-medium text-foreground">Edit</Text>
      </Pressable>
    </View>
  );
  if (all.length === 0) {
    return (
      <Card compact className="px-3">
        {header}
      </Card>
    );
  }
  return (
    <Card compact className="px-3">
      {header}
      <Animated.View entering={fadeIn} key={list.length} className="flex-row flex-wrap gap-y-3">
        {list.map((m, i) => (
          <GoalBar
            key={m.id}
            className="w-1/3 pr-3"
            label={m.def.label}
            value={metricValue(total, m.def, rule)}
            goal={goalOf(targets, m.def.kind, m.def.key)}
            unit={m.def.unit}
            tone={TONES[i % TONES.length]}
            tag={m.def.derived ? 'calc.' : undefined}
          />
        ))}
      </Animated.View>
      {all.length > COLLAPSED ? (
        <Pressable accessibilityRole="button" onPress={() => setOpen((o) => !o)} className="flex-row items-center justify-center gap-1.5 py-1">
          <Text className="text-xs font-medium text-lavender">{open ? 'Show fewer' : `Show all ${all.length}`}</Text>
          <Chevron direction={open ? 'up' : 'down'} />
        </Pressable>
      ) : null}
    </Card>
  );
}
