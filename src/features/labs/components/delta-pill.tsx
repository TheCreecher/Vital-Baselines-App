import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';

export function DeltaPill({ pct, tone }: { pct?: number; tone: 'mint' | 'rose' | 'muted' }) {
  if (pct === undefined) {
    return (
      <View className="rounded-full border border-border px-2 py-0.5">
        <Text className="text-xs text-muted">First test</Text>
      </View>
    );
  }
  const color = tone === 'rose' ? Palette.rose : tone === 'mint' ? Palette.mint : Palette.muted;
  return (
    <View className={cn('flex-row items-center gap-0.5 rounded-full border px-2 py-0.5', tone === 'rose' ? 'border-rose/60 bg-rose/10' : 'border-mint/60 bg-mint/10')}>
      <Icon name={pct < 0 ? 'arrow-down' : pct > 0 ? 'arrow-up' : 'minus'} size={12} color={color} />
      <Text className={cn('text-xs font-semibold', tone === 'rose' ? 'text-rose' : 'text-mint')}>{trimNumber(Math.abs(pct), 0)}%</Text>
    </View>
  );
}
