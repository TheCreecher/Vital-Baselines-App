import { Switch, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';

interface Props {
  icon: IconName;
  color: string;
  title: string;
  subtitle: string;
  summary: string[];
  value: boolean;
  onToggle: () => void;
}

export function SectionToggleRow({ icon, color, title, subtitle, summary, value, onToggle }: Props) {
  return (
    <View className="flex-row items-center gap-3 py-2">
      <Icon name={icon} size={24} color={color} />
      <View className="flex-1">
        <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>{title}</Text>
        <Text className="text-xs text-lavender" numberOfLines={1}>{subtitle}</Text>
      </View>
      <View className="w-20">
        <Text className="text-xs text-foreground" numberOfLines={1}>{summary[0]}</Text>
        <Text className="text-xs text-lavender" numberOfLines={1}>{summary[1]}</Text>
      </View>
      <Switch
        accessibilityLabel={`Include ${title}`}
        value={value}
        onValueChange={onToggle}
        trackColor={{ true: Palette.indigo, false: Palette.inset }}
        thumbColor={Palette.white}
        ios_backgroundColor={Palette.inset}
      />
    </View>
  );
}
