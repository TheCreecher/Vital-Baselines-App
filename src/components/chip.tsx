import { Text } from 'react-native';

import { Pressable } from '@/components/pressable';
import { cn } from '@/lib/cn';

type ChipProps = {
  label: string;
  selected?: boolean;
  tone?: 'violet' | 'mint' | 'indigo';
  onPress?: () => void;
  onLongPress?: () => void;
};

const ON: Record<NonNullable<ChipProps['tone']>, string> = {
  violet: 'bg-violet',
  mint: 'bg-mint',
  indigo: 'bg-indigo',
};

export function Chip({ label, selected, tone = 'violet', onPress, onLongPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      className={cn('rounded-full px-3 py-1.5', selected ? ON[tone] : 'bg-inset')}>
      <Text className={cn('text-xs font-medium', selected && tone === 'mint' ? 'text-ink' : selected ? 'text-white' : 'text-muted')}>
        {label}
      </Text>
    </Pressable>
  );
}
