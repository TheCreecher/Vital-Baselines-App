import { Text } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { PlanStatus } from '@/features/nutrition/types/nutrition';
import { durations, easings } from '@/lib/motion';

const STYLE: Record<PlanStatus, { box: string; text: string; label: string }> = {
  planned: { box: 'bg-inset', text: 'text-muted', label: 'Planned' },
  logged: { box: 'bg-mint', text: 'text-ink', label: 'Logged' },
  skipped: { box: 'bg-inset', text: 'text-dim', label: 'Skipped' },
};

/** Re-keyed on status so a change fades the new badge in. */
export function PlanStatusBadge({ status }: { status: PlanStatus }) {
  const s = STYLE[status];
  return (
    <Animated.View key={status} entering={FadeIn.duration(durations.gentle).easing(easings.enter)} className={`rounded-full px-2 py-0.5 ${s.box}`}>
      <Text className={`text-xs font-semibold ${s.text}`}>{s.label}</Text>
    </Animated.View>
  );
}
