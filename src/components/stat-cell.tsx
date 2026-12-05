import { Children, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { cn } from '@/lib/cn';

type StatCellProps = {
  label: string;
  icon?: IconName;
  iconColor?: string;
  value: string;
  unit?: string;
  sub?: string;
  subTone?: 'muted' | 'mint';
  valueTone?: 'foreground' | 'mint';
  onPress?: () => void;
};

/** One labeled metric in a divided row (label + big value + unit + small line under). */
export function StatCell({ label, icon, iconColor, value, unit, sub, subTone = 'muted', valueTone = 'foreground', onPress }: StatCellProps) {
  const body = (
    <View className="gap-1">
      <View className="flex-row items-center gap-1">
        {icon ? <Icon name={icon} size={12} color={iconColor} /> : null}
        <Text className="text-xs text-muted" numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit className={cn('text-xl font-semibold', valueTone === 'mint' ? 'text-mint' : 'text-foreground')}>
        {value}
        {unit ? <Text className="text-sm font-medium"> {unit}</Text> : null}
      </Text>
      {sub ? (
        <Text numberOfLines={1} className={cn('text-xs', subTone === 'mint' ? 'text-mint' : 'text-muted')}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
  if (!onPress) return <View className="flex-1">{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} className="flex-1">
      {body}
    </Pressable>
  );
}

/** Row of StatCells with hairline vertical dividers between them. */
export function StatRow({ children }: { children: ReactNode }) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View className="flex-row items-stretch">
      {items.map((c, i) => (
        <View key={i} className="flex-1 flex-row">
          {i > 0 ? <View className="w-px bg-border" /> : null}
          <View className={cn('flex-1', i > 0 ? 'pl-3' : null, i < items.length - 1 ? 'pr-2' : null)}>{c}</View>
        </View>
      ))}
    </View>
  );
}
