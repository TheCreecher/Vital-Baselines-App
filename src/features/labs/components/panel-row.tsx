import { Text, View } from 'react-native';

import { Chevron } from '@/components/chevron';
import { Pressable } from '@/components/pressable';
import { DeltaPill } from '@/features/labs/components/delta-pill';
import { RangeBar } from '@/features/labs/components/range-bar';
import type { PanelView } from '@/features/labs/hooks/use-labs-screen';
import { fmtValue } from '@/features/labs/utils/lab-display';
import { fmtDate, fmtMonthYear } from '@/lib/dates';
import { cn } from '@/lib/cn';

/** One lab panel: name and date, its key marker with range bar, and change vs the prior test. */
export function PanelRow({ view, trends, onPress }: { view: PanelView; trends: boolean; onPress: () => void }) {
  const k = view.key;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${view.panel.title} details`} onPress={onPress} className="flex-row items-center gap-2 py-2.5">
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>
          {view.panel.short}
        </Text>
        <Text className="text-xs text-lavender">{view.latest ? fmtDate(view.latest.date) : 'No results yet · tap to add'}</Text>
      </View>
      {k && k.value !== undefined ? (
        <>
          <View className="w-16 gap-0.5 border-l border-border pl-2">
            <Text className="text-xs text-muted" numberOfLines={1}>
              {k.marker.short ?? k.marker.label}
            </Text>
            <Text className="text-lg font-bold text-foreground">{fmtValue(k.value, k.spec)}</Text>
            <Text className="text-xs text-muted" numberOfLines={1}>
              {k.spec.label}
            </Text>
          </View>
          {trends ? (
            <Spark history={view.history} />
          ) : (
            <View className="w-24 gap-1">
              <Text className="text-center text-xs text-lavender">{rangeText(k)}</Text>
              <RangeBar value={k.value} range={k.range} status={k.status} />
              <Text className={cn('text-center text-xs', k.status === 'Normal' ? 'text-mint' : 'text-rose')}>{k.status}</Text>
            </View>
          )}
          <View className="w-16 items-center gap-1 border-l border-border">
            <DeltaPill pct={k.pct} tone={k.tone} />
            {view.prior ? <Text className="text-xs text-muted">vs {fmtMonthYear(view.prior.date)}</Text> : null}
          </View>
        </>
      ) : null}
      <Chevron direction="right" size={16} />
    </Pressable>
  );
}

function rangeText(k: NonNullable<PanelView['key']>): string {
  const { low, high } = k.range;
  const f = (v: number) => fmtValue(v, k.spec);
  if (low !== undefined && high !== undefined) return `${f(low)} – ${f(high)}`;
  if (low !== undefined) return `≥ ${f(low)}`;
  if (high !== undefined) return `≤ ${f(high)}`;
  return '';
}

function Spark({ history }: { history: { t: number; v: number }[] }) {
  const shown = history.slice(-6);
  const max = Math.max(...shown.map((h) => h.v), 1e-6);
  const min = Math.min(...shown.map((h) => h.v));
  return (
    <View className="h-10 w-24 flex-row items-end justify-center gap-1">
      {shown.map((h, i) => (
        <View
          key={h.t}
          className={cn('w-2.5 rounded-sm', i === shown.length - 1 ? 'bg-mint' : 'bg-violet/60')}
          style={{ height: `${30 + (max === min ? 40 : ((h.v - min) / (max - min)) * 70)}%` }}
        />
      ))}
    </View>
  );
}
