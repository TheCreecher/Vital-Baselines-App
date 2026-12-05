import type { ImageSourcePropType } from 'react-native';
import { Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon-badge';
import { Image } from '@/components/image';

type ScreenHeaderProps = {
  icon: IconName;
  iconColor: string;
  title: string;
  subtitle: string;
  art?: ImageSourcePropType;
};

/** Tab title row: tinted glyph, large title, lavender subtitle and the mascot on the right. */
export function ScreenHeader({ icon, iconColor, title, subtitle, art }: ScreenHeaderProps) {
  return (
    <View className="flex-row items-center gap-3 px-1">
      <Icon name={icon} size={34} color={iconColor} />
      <View className="flex-1 gap-0.5">
        <Text className="text-2xl font-bold text-foreground">{title}</Text>
        <Text className="text-sm text-lavender">{subtitle}</Text>
      </View>
      {art ? <Image source={art} className="h-20 w-24" contentFit="contain" accessibilityIgnoresInvertColors /> : null}
    </View>
  );
}
