import { ActivityIndicator, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { cn } from '@/lib/cn';

interface Props {
  icon: IconName;
  color: string;
  title: string;
  subtitle: string;
  busy?: boolean;
  onPress: () => void;
  className?: string;
}

export function ActionTile({ icon, color, title, subtitle, busy, onPress, className }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} className={cn('flex-1', className)}>
      <Card compact>
        <View className="flex-row items-center gap-3">
          <Icon name={icon} size={26} color={color} />
          <View className="flex-1">
            <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>{title}</Text>
            <Text className="text-xs text-lavender" numberOfLines={1}>{subtitle}</Text>
          </View>
          {busy ? <ActivityIndicator color={Palette.mint} /> : <Chevron size={12} />}
        </View>
      </Card>
    </Pressable>
  );
}
