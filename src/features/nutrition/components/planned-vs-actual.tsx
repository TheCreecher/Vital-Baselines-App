import { Text, View } from 'react-native';

import { useMetricTiers } from '@/features/nutrition/hooks/use-metric-tiers';
import { DEFAULT_TARGETS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Nutrients } from '@/features/nutrition/types/nutrition';
import { goalOf } from '@/features/nutrition/utils/ceilings';
import { metricValue } from '@/features/nutrition/utils/metric-value';
import { trimNumber } from '@/lib/units';

type PlannedVsActualProps = {
  profileID: string;
  planned: Nutrients;
  actual: Nutrients;
};

const fmt = (v: number) => trimNumber(v, v < 10 ? 1 : 0);

/** Planned beside recorded for each Primary metric, with any ceiling the plan or the day goes over. */
export function PlannedVsActual({ profileID, planned, actual }: PlannedVsActualProps) {
  const rule = useNutritionStore((s) => s.netCarbRule);
  const targets = useNutritionStore((s) => s.targets[profileID]) ?? DEFAULT_TARGETS;
  const tiers = useMetricTiers();
  const rows = tiers.primary.map((m) => {
    const p = metricValue(planned, m.def, rule);
    const a = metricValue(actual, m.def, rule);
    const ceiling = goalOf(targets, m.def.kind, m.def.key).ceiling;
    return { id: m.id, label: m.def.label, unit: m.def.unit, p, a, ceiling, over: ceiling !== undefined && (p > ceiling || a > ceiling) };
  });
  if (rows.length === 0) return null;
  return (
    <View className="gap-1 rounded-xl bg-inset px-3 py-2.5">
      <View className="flex-row">
        <Text className="flex-1 text-xs font-semibold text-muted">Planned vs actual</Text>
        <Text className="w-20 text-right text-xs font-semibold text-muted">Planned</Text>
        <Text className="w-20 text-right text-xs font-semibold text-muted">Actual</Text>
      </View>
      {rows.map((r) => (
        <View key={r.id} className="flex-row items-center">
          <Text className={r.over ? 'flex-1 text-xs font-medium text-rose' : 'flex-1 text-xs text-foreground'} numberOfLines={1}>
            {r.label}
            {r.ceiling !== undefined ? ` · ceiling ${fmt(r.ceiling)}` : ''}
          </Text>
          <Text className={r.ceiling !== undefined && r.p > r.ceiling ? 'w-20 text-right text-xs font-medium text-rose' : 'w-20 text-right text-xs text-foreground'}>
            {fmt(r.p)} {r.unit}
          </Text>
          <Text className={r.ceiling !== undefined && r.a > r.ceiling ? 'w-20 text-right text-xs font-medium text-rose' : 'w-20 text-right text-xs text-foreground'}>
            {fmt(r.a)} {r.unit}
          </Text>
        </View>
      ))}
      <Text className="text-xs text-dim">Planned and skipped items never count toward the day's totals. Actual is what you recorded.</Text>
    </View>
  );
}
