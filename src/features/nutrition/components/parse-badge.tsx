import { Text, View } from 'react-native';

import type { ParseBadge as Badge } from '@/features/nutrition/types/parse';
import { cn } from '@/lib/cn';

const LABEL: Record<Badge, string> = {
  converted: 'converted',
  derived: 'derived',
  ambiguous: 'ambiguous',
  dvOnly: '%DV only — not recorded',
  inferred: 'inferred',
  conflict: 'conflict',
};

const TONE: Record<Badge, string> = {
  converted: 'text-sky',
  derived: 'text-lavender',
  ambiguous: 'text-amber',
  dvOnly: 'text-muted',
  inferred: 'text-amber',
  conflict: 'text-rose',
};

export function ParseBadge({ badge, label }: { badge: Badge; label?: string }) {
  return (
    <View className="rounded-full bg-inset px-2 py-0.5">
      <Text className={cn('text-xs font-medium', TONE[badge])}>{label ?? LABEL[badge]}</Text>
    </View>
  );
}
