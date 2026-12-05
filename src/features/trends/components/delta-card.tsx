import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge, type Tint } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import type { Series } from '@/features/trends/types/trends';
import type { Deltas } from '@/features/trends/utils/metrics';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';

function signed(v: number | undefined, digits: number, unit: string): string {
  if (v === undefined) return '—';
  const s = v > 0 ? '+' : v < 0 ? '−' : '±';
  return `${s}${trimNumber(Math.abs(v), digits)} ${unit}`;
}

/** Latest value with change vs the previous entry and vs the range baseline. */
export function DeltaCard({ series, d, tint }: { series: Series; d: Deltas; tint: Tint }) {
  const prev = d.vsPrevious;
  const down = prev !== undefined && prev < 0;
  const tone = tint === 'mint' ? 'text-mint' : 'text-mint';
  return (
    <Card compact className="flex-1">
      <View className="gap-2">
        <View className="flex-row items-center gap-2">
          <IconBadge icon={series.metric.icon} tint={tint} size="sm" />
          <View className="flex-1">
            <Text className="text-xs text-lavender" numberOfLines={1}>
              {series.metric.label}
            </Text>
            <Text className="text-xl font-bold text-foreground" numberOfLines={1}>
              {d.latest ? `${trimNumber(d.latest.v, series.digits)} ${series.unit}` : '—'}
            </Text>
          </View>
        </View>
        <View className="flex-row items-end">
          <View className="flex-1 gap-0.5">
            <View className="flex-row items-center gap-0.5">
              {prev !== undefined && prev !== 0 ? <Icon name={down ? 'arrow-down' : 'arrow-up'} size={13} color={down ? Palette.mint : Palette.amber} /> : null}
              <Text className={cn('text-sm font-semibold', down ? tone : prev !== undefined && prev > 0 ? 'text-amber' : 'text-foreground')} numberOfLines={1}>
                {signed(prev, series.digits, series.unit)}
              </Text>
            </View>
            <Text className="text-xs text-muted">vs. previous</Text>
          </View>
          <View className="h-8 w-px bg-border" />
          <View className="flex-1 items-end gap-0.5">
            <Text className={cn('text-sm font-semibold', (d.vsBaseline ?? 0) < 0 ? 'text-mint' : (d.vsBaseline ?? 0) > 0 ? 'text-amber' : 'text-foreground')} numberOfLines={1}>
              {signed(d.vsBaseline, series.digits, series.unit)}
            </Text>
            <Text className="text-xs text-muted">vs. baseline</Text>
          </View>
        </View>
      </View>
    </Card>
  );
}
