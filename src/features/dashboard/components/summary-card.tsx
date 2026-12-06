import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import type { MetricSummary } from '@/features/dashboard/types/dashboard';
import { trimNumber } from '@/lib/units';

/** One metric group (Body, Vitals, Nutrition…) with a value, a caption and the plain change vs the prior period per metric. */
export function SummaryCard({ group, items }: { group: string; items: MetricSummary[] }) {
  return (
    <Card compact className="gap-2 px-3">
      <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{group}</Text>
      {items.map((m) => (
        <View key={m.id} accessible accessibilityLabel={`${m.label}: ${m.value === undefined ? m.caption : `${trimNumber(m.value, m.digits)} ${m.unit}, ${m.caption}`}${m.delta ? `, ${m.delta}` : ''}`} className="flex-row items-center gap-2.5 py-1">
          <Icon name={m.icon} size={18} color={Palette.violet} />
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">{m.label}</Text>
            <Text className="text-xs text-lavender">{m.caption}</Text>
          </View>
          <View className="items-end gap-0.5">
            {m.value === undefined ? (
              <Text className="text-base font-semibold text-dim">—</Text>
            ) : (
              <Text className="text-base font-semibold text-foreground">
                {trimNumber(m.value, m.digits)}
                <Text className="text-xs font-normal text-muted">{m.unit ? ` ${m.unit}` : ''}</Text>
              </Text>
            )}
            {m.delta ? <Text className="text-xs text-muted">{m.delta}</Text> : null}
          </View>
        </View>
      ))}
    </Card>
  );
}
