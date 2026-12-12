import { Text, View } from 'react-native';

import { useMetricTiers } from '@/features/nutrition/hooks/use-metric-tiers';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Nutrients } from '@/features/nutrition/types/nutrition';
import { fiberOf } from '@/features/nutrition/utils/net-carbs';
import { metricValue } from '@/features/nutrition/utils/metric-value';
import { trimNumber } from '@/lib/units';

const fmt = (v: number) => trimNumber(v, v < 10 ? 1 : 0);

/** Macros plus every Primary metric for a set of nutrients (one serving, a plan item, a day). */
export function ServingSummary({ n }: { n: Nutrients }) {
  const rule = useNutritionStore((s) => s.netCarbRule);
  const tiers = useMetricTiers();
  const micros = tiers.primary.filter((m) => m.def.kind === 'micro');
  return (
    <View className="gap-1 rounded-xl bg-inset px-3 py-2.5">
      <Text className="text-base font-semibold text-foreground">
        {Math.round(n.calories)} cal · {fmt(n.protein)} g protein
      </Text>
      <Text className="text-xs text-muted">
        {fmt(n.carbs)} g carbs · {fmt(netCarbs(n, rule))} g net · {fmt(n.fat)} g fat · {fmt(fiberOf(n))} g fiber
      </Text>
      {micros.length > 0 ? (
        <Text className="text-xs text-muted">{micros.map((m) => `${m.def.label} ${fmt(metricValue(n, m.def, rule))} ${m.def.unit}`).join(' · ')}</Text>
      ) : null}
    </View>
  );
}
