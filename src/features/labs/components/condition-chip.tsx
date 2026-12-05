import { Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import type { Condition } from '@/features/labs/types/labs';

const TONE: Record<Condition['tone'], { icon: IconName; color: string; text: string }> = {
  rose: { icon: 'heart', color: Palette.rose, text: 'text-rose' },
  violet: { icon: 'water', color: Palette.violet, text: 'text-foreground' },
  mint: { icon: 'leaf', color: Palette.mint, text: 'text-foreground' },
  amber: { icon: 'lightning-bolt', color: Palette.amber, text: 'text-foreground' },
};

export function ConditionChip({ condition, onPress }: { condition: Condition; onPress: () => void }) {
  const t = TONE[condition.tone];
  const year = new Date(condition.diagnosedAt).getFullYear();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={condition.name} onPress={onPress} className="flex-row items-center gap-2 rounded-full bg-inset py-2 pl-3 pr-4">
      <Icon name={t.icon} size={20} color={t.color} />
      <View>
        <Text className={`text-xs font-semibold ${t.text}`}>{condition.name}</Text>
        <Text className="text-xs text-lavender">{condition.resolvedAt ? `Resolved ${new Date(condition.resolvedAt).getFullYear()}` : `Diagnosed ${year}`}</Text>
      </View>
    </Pressable>
  );
}
