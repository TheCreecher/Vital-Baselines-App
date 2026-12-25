import { Text, View } from 'react-native';

import { Chevron } from '@/components/chevron';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { RangeBar } from '@/features/labs/components/range-bar';
import type { PanelView } from '@/features/labs/hooks/use-labs-screen';
import { fmtValue } from '@/features/labs/utils/lab-display';
import { fmtDate } from '@/lib/dates';
import { cn } from '@/lib/cn';

type PanelRowProps = {
  view: PanelView;
  trends: boolean;
  onPress: () => void;
  /** Long-press picks which marker this row shows. */
  onPin?: () => void;
  onRetake?: () => void;
};

/**
 * One lab panel in three lines: name and latest draw date; the pinned (or key) marker with its
 * value, range tag and bar; then the previous reading and the retake chip.
 */
export function PanelRow({ view, trends, onPress, onPin, onRetake }: PanelRowProps) {
  const k = view.key;
  const has = k !== undefined && k.value !== undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${view.panel.title} details`}
      accessibilityHint={onPin ? 'Long press to choose the marker this row shows' : undefined}
      onPress={onPress}
      onLongPress={onPin}
      className="flex-row items-center gap-2 py-2.5">
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-baseline gap-2">
          <Text className="min-w-0 shrink text-sm font-semibold text-foreground" numberOfLines={1}>
            {view.panel.short}
          </Text>
          <Text className="min-w-0 flex-1 text-right text-xs text-lavender" numberOfLines={1}>
            {view.latest ? fmtDate(view.latest.date) : 'No results yet · tap to add'}
          </Text>
        </View>

        {k ? (
          <View className="flex-row items-center gap-2">
            {view.pinned ? <Icon name="pin" size={12} color={Palette.lavender} /> : null}
            <Text className="min-w-0 shrink text-xs text-muted" numberOfLines={1}>
              {k.marker.short ?? k.marker.label}
            </Text>
            <Text className="text-sm font-bold text-foreground" numberOfLines={1}>
              {has ? `${fmtValue(k.value, k.spec)} ${k.spec.label}`.trim() : '—'}
            </Text>
            {has && k.status ? (
              <View className={cn('rounded-full px-1.5 py-0.5', k.status === 'Within Range' ? 'bg-mint/15' : 'bg-rose/15')}>
                <Text className={cn('text-xs font-semibold', k.status === 'Within Range' ? 'text-mint' : 'text-rose')}>{k.status}</Text>
              </View>
            ) : null}
            {k.printedFlag ? <Text className="text-xs text-muted">Report flag {k.printedFlag}</Text> : null}
            <View className="min-w-12 flex-1">
              {has && trends ? <Spark history={view.history} /> : null}
              {has && !trends && k.value !== undefined ? <RangeBar value={k.value} range={k.range} status={k.status} /> : null}
            </View>
          </View>
        ) : null}

        {k ? (
          <View className="flex-row items-center gap-2">
            <Text className="min-w-0 flex-1 text-xs text-muted" numberOfLines={1}>
              {view.prev ? `Prev ${`${fmtValue(view.prev.value, k.spec)} ${k.spec.label}`.trim()} · ${fmtDate(view.prev.date)}` : has ? `No earlier reading · ${rangeText(k)}` : 'No earlier reading'}
            </Text>
            {onRetake ? <RetakeChip date={view.retake} onPress={onRetake} /> : null}
          </View>
        ) : null}
      </View>
      <Chevron direction="right" size={16} />
    </Pressable>
  );
}

function RetakeChip({ date, onPress }: { date?: string; onPress: () => void }) {
  const overdue = date !== undefined && new Date(date).getTime() < Date.now();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={date ? `Retake due ${fmtDate(date)}, change` : 'Set retake date'}
      onPress={onPress}
      className={cn('flex-row items-center gap-1 rounded-full border px-2 py-0.5', overdue ? 'border-rose' : 'border-border')}>
      <Icon name="calendar-refresh-outline" size={12} color={overdue ? Palette.rose : Palette.lavender} />
      <Text className={cn('text-xs font-semibold', overdue ? 'text-rose' : 'text-lavender')} numberOfLines={1}>
        {date ? `Retake due ${fmtDate(date)}` : 'Set retake'}
      </Text>
    </Pressable>
  );
}

/** The range as the lab printed it: strict bounds keep < and >, inclusive ones read ≤ and ≥. */
export function rangeText(k: NonNullable<PanelView['key']>): string {
  const { low, high, lowInclusive, highInclusive, text } = k.range;
  const f = (v: number) => fmtValue(v, k.spec);
  const t = (text ?? '').trim();
  if (t !== '') return `Printed reference range ${t}`;
  if (low !== undefined && high !== undefined) return `Printed reference range ${f(low)} – ${f(high)}`;
  if (low !== undefined) return `Printed reference range ${lowInclusive === false ? '>' : '≥'} ${f(low)}`;
  if (high !== undefined) return `Printed reference range ${highInclusive === false ? '<' : '≤'} ${f(high)}`;
  return 'No printed reference range';
}

function Spark({ history }: { history: { t: number; v: number }[] }) {
  const shown = history.slice(-6);
  const max = Math.max(...shown.map((h) => h.v), 1e-6);
  const min = Math.min(...shown.map((h) => h.v));
  return (
    <View className="h-6 flex-row items-end justify-end gap-1">
      {shown.map((h, i) => (
        <View
          key={h.t}
          className={cn('w-2 rounded-sm', i === shown.length - 1 ? 'bg-mint' : 'bg-violet/60')}
          style={{ height: `${30 + (max === min ? 40 : ((h.v - min) / (max - min)) * 70)}%` }}
        />
      ))}
    </View>
  );
}
