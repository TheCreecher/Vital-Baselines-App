import { useWindowDimensions, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { type BarTone } from '@/components/progress-bar';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { GoalBar } from '@/features/nutrition/components/goal-bar';
import { MacroRing } from '@/features/nutrition/components/macro-ring';
import { useMetricTiers } from '@/features/nutrition/hooks/use-metric-tiers';
import type { NetCarbRule, Nutrients, Targets } from '@/features/nutrition/types/nutrition';
import { goalOf } from '@/features/nutrition/utils/ceilings';
import { metricValue } from '@/features/nutrition/utils/metric-value';
import { describeRule } from '@/features/nutrition/utils/net-carbs';
import { KCAL } from '@/features/nutrition/utils/plan';
import { useNow } from '@/hooks/use-now';
import { fmtDuration, fmtTime } from '@/lib/dates';

type TargetsCardProps = {
  total: Nutrients;
  net: number;
  targets: Targets;
  rule: NetCarbRule;
  lastMealAt: string | undefined;
  isToday: boolean;
  onEdit: () => void;
  onRule: () => void;
  onMetrics: () => void;
};

const TONES: BarTone[] = ['mint', 'violet', 'sky', 'amber'];

export function TargetsCard({ total, net, targets, rule, lastMealAt, isToday, onEdit, onRule, onMetrics }: TargetsCardProps) {
  const now = useNow();
  const fasting = lastMealAt ? `Fasting ${fmtDuration(now - new Date(lastMealAt).getTime())} · since ${fmtTime(lastMealAt)}` : 'Fasting · no meal logged yet';
  const { width } = useWindowDimensions();
  const ring = Math.min(84, Math.floor((width - 24 - 32 - 36) / 4));
  const tiers = useMetricTiers();
  const ringOn = (key: string) => tiers.placementOf(`macro:${key}`) !== 'hidden';
  const macroCal = total.protein * KCAL.protein + net * KCAL.carbs + total.fat * KCAL.fat;
  const pct = (kcal: number) => (macroCal > 0 ? Math.round((kcal / macroCal) * 100) : 0);
  const rings = [
    { key: 'calories', label: 'Calories', value: total.calories, target: targets.calories, color: Palette.mint, icon: 'fire' as const },
    { key: 'protein', label: 'Protein', value: total.protein, target: targets.protein, unit: 'g', color: Palette.violet, icon: 'dumbbell' as const },
    { key: 'netCarbs', label: 'Net carbs', value: net, target: targets.netCarbs, unit: 'g', color: Palette.sky, icon: 'barley' as const },
    { key: 'fat', label: 'Fat', value: total.fat, target: targets.fat, unit: 'g', color: Palette.amber, icon: 'water-outline' as const },
  ].filter((r) => ringOn(r.key));
  const bars = tiers.primary;
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <Icon name="bullseye-arrow" size={26} color={Palette.mint} />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">{isToday ? 'Daily targets' : 'Targets for this day'}</Text>
          {isToday ? (
            <View className="flex-row items-center gap-1">
              <Icon name="timer-outline" size={12} color={Palette.mint} />
              <Text className="text-xs font-medium text-mint">{fasting}</Text>
            </View>
          ) : (
            <Text className="text-xs text-muted">Totals for the day shown above</Text>
          )}
        </View>
        <Pressable accessibilityRole="button" onPress={onEdit} className="rounded-full bg-inset px-3 py-1.5">
          <Text className="text-xs font-medium text-foreground">Edit targets</Text>
        </Pressable>
      </View>
      {rings.length === 0 && bars.length === 0 ? (
        <Text className="text-sm text-muted">No Primary metrics. Choose them under Metrics; logged meals are kept.</Text>
      ) : null}
      <View className={rings.length < 4 ? 'flex-row justify-around' : 'flex-row justify-between'}>
        {rings.map((r) => (
          <View key={r.label} className="items-center gap-1">
            <MacroRing value={r.value} target={r.target} unit={r.unit} color={r.color} icon={r.icon} size={ring} />
            <Text className={r.label === 'Calories' ? 'text-xs text-mint' : 'text-xs text-foreground'}>{r.label}</Text>
          </View>
        ))}
      </View>
      <View className="h-px bg-border" />
      <View className="flex-row flex-wrap gap-y-3">
        {bars.map((m, i) => (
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
      </View>
      <View className="flex-row gap-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Net-carb rule" onPress={onRule} className="flex-1 flex-row items-center gap-2 rounded-xl bg-inset px-3 py-2">
          <Icon name="calculator-variant-outline" size={14} color={Palette.sky} />
          <Text className="flex-1 text-xs text-muted">
            Net carbs: {describeRule(rule)}
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Metrics" onPress={onMetrics} className="flex-row items-center gap-1.5 rounded-xl bg-inset px-3 py-2">
          <Icon name="tune-variant" size={14} color={Palette.lavender} />
          <Text className="text-xs font-medium text-foreground">Metrics</Text>
        </Pressable>
      </View>
      {macroCal > 0 ? (
        <Text className="text-xs text-muted">
          Macro kcal {Math.round(macroCal).toLocaleString()} · Protein {pct(total.protein * KCAL.protein)}% · Net carbs {pct(net * KCAL.carbs)}% · Fat{' '}
          {pct(total.fat * KCAL.fat)}% (4/4/9 kcal per g)
        </Text>
      ) : null}
    </Card>
  );
}
