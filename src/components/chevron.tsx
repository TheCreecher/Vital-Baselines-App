import { MaterialCommunityIcons } from '@expo/vector-icons';

import { Palette } from '@/constants/theme';

type Direction = 'right' | 'down' | 'up' | 'left';

/** Disclosure glyph for drawers and pressable tiles. Only render it inside something pressable. */
export function Chevron({ direction = 'right', size = 18, color = Palette.muted }: { direction?: Direction; size?: number; color?: string }) {
  const name = `chevron-${direction}` as 'chevron-down';
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}
