import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { Palette } from '@/constants/theme';
import { cn } from '@/lib/cn';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export type Tint = 'violet' | 'indigo' | 'mint' | 'sky' | 'amber' | 'rose' | 'inset';

const BG: Record<Tint, string> = {
  violet: 'bg-violet',
  indigo: 'bg-indigo',
  mint: 'bg-mint',
  sky: 'bg-sky',
  amber: 'bg-amber',
  rose: 'bg-rose',
  inset: 'bg-inset',
};

const fg = (tint: Tint): string =>
  ({
    violet: Palette.white,
    indigo: Palette.white,
    mint: Palette.ink,
    sky: Palette.onAccent,
    amber: Palette.ink,
    rose: Palette.white,
    inset: Palette.lavender,
  })[tint];

/** The round tinted icon that leads every section header. */
export function IconBadge({ icon, tint = 'violet', size = 'md' }: { icon: IconName; tint?: Tint; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'size-8' : 'size-10';
  return (
    <View className={cn(box, 'rounded-full items-center justify-center', BG[tint])}>
      <MaterialCommunityIcons name={icon} size={size === 'sm' ? 16 : 20} color={fg(tint)} />
    </View>
  );
}

export function Icon({ name, size = 14, color = Palette.lavender }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}
