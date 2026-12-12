import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { ProgressBar, type BarTone } from '@/components/progress-bar';
import { Palette } from '@/constants/theme';
import { goalLine, type Goal } from '@/features/nutrition/utils/ceilings';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';

type GoalBarProps = {
  label: string;
  value: number;
  goal: Goal;
  unit: string;
  tone: BarTone;
  /** Tag shown after the label, e.g. "est." for a calculated value. */
  tag?: string;
  className?: string;
};

/** One metric against its target or ceiling. Over a ceiling: rose bar, warning icon and the amount over. */
export function GoalBar({ label, value, goal, unit, tone, tag, className }: GoalBarProps) {
  const line = goalLine(value, goal, unit);
  const limit = goal.ceiling ?? goal.target;
  return (
    <View className={cn('gap-1', className)} accessible accessibilityLabel={`${label}: ${trimNumber(value, 1)} ${unit}. ${line.text}`}>
      <View className="flex-row items-center gap-1">
        {line.over ? <Icon name="alert-circle-outline" size={12} color={Palette.rose} /> : null}
        <Text numberOfLines={1} className="shrink text-xs text-muted">
          {label}
          {tag ? <Text className="text-dim"> · {tag}</Text> : null}
        </Text>
      </View>
      <Text className="text-xs text-foreground">
        <Text className={line.over ? 'font-semibold text-rose' : 'text-foreground'}>{trimNumber(value, value < 10 ? 1 : 0)}</Text>
        <Text className="text-muted"> / {limit > 0 ? trimNumber(limit, limit < 10 ? 1 : 0) : '—'} {unit}</Text>
      </Text>
      <ProgressBar value={limit ? value / limit : 0} tone={line.over ? 'rose' : tone} />
      <Text numberOfLines={2} className={line.over ? 'text-xs font-medium text-rose' : 'text-xs text-dim'}>
        {line.text}
      </Text>
    </View>
  );
}
