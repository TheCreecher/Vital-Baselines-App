import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import { timing } from '@/lib/motion';

type MacroRingProps = {
  value: number;
  target: number;
  unit?: string;
  color: string;
  icon: IconName;
  size: number;
};

/** One daily-target ring: sweeps in to the eaten share of the target. */
export function MacroRing({ value, target, unit, color, icon, size }: MacroRingProps) {
  const stroke = Math.max(5, size * 0.07);
  const r = size / 2 - stroke / 2;
  const path = Skia.Path.Make();
  path.addCircle(size / 2, size / 2, r);
  const progress = useSharedValue(0);
  const share = target > 0 ? Math.min(1, value / target) : 0;
  useEffect(() => {
    progress.set(withTiming(share, timing.draw));
  }, [share, progress]);
  const end = useDerivedValue(() => progress.get());
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Canvas style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: '-90deg' }] }}>
        <Path path={path} style="stroke" strokeWidth={stroke} color={Palette.inset} />
        <Path path={path} style="stroke" strokeWidth={stroke} strokeCap="round" color={color} start={0} end={end} />
      </Canvas>
      <Icon name={icon} size={14} color={color} />
      <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
        {Math.round(value).toLocaleString()}
        {unit ? <Text className="text-xs text-muted"> {unit}</Text> : null}
      </Text>
      <Text className="text-xs text-muted" numberOfLines={1}>
        of {Math.round(target).toLocaleString()}
        {unit ? ` ${unit}` : ' cal'}
      </Text>
    </View>
  );
}
