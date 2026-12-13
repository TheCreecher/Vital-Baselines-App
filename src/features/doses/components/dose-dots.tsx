import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { markState, useDosesStore } from '@/features/doses/store/doses-store';
import { useMarks } from '@/hooks/use-history';
import type { DoseState } from '@/features/doses/types/doses';
import { DOSE_LABEL, nextDoseState, scheduledSlots } from '@/features/doses/utils/cycle';
import type { Med } from '@/features/labs/types/labs';
import { cn } from '@/lib/cn';
import { timing } from '@/lib/motion';

const LOOK: Record<DoseState, { box: string; icon: IconName | null; color: string }> = {
  unmarked: { box: 'border-2 border-dim bg-transparent', icon: null, color: Palette.dim },
  taken: { box: 'bg-mint', icon: 'check-bold', color: Palette.ink },
  combined: { box: 'bg-sky', icon: 'link-variant', color: Palette.ink },
  missed: { box: 'bg-rose', icon: 'close-thick', color: Palette.ink },
};

interface DoseDotsProps {
  med: Med;
  day: string;
  readOnly?: boolean;
  /** Show the slot name under each dot. */
  labels?: boolean;
}

/** One dot per scheduled slot. Each tap moves it to the next state: taken, combined (if allowed), missed, not marked. */
export function DoseDots({ med, day, readOnly = false, labels = true }: DoseDotsProps) {
  const slots = scheduledSlots(med);
  const marks = useMarks(day);
  const setMark = useDosesStore((s) => s.setMark);
  if (slots.length === 0) return null;
  return (
    <View className="flex-row gap-2">
      {slots.map((slot) => {
        const state = markState(marks, med.id, day, slot);
        const cycle = () => {
          const next = nextDoseState(state, Boolean(med.allowCombined));
          setMark({ medID: med.id, profileID: med.profileID, day, slot, state: next });
          if (next === 'taken') Presets.System.notificationSuccess();
          if (next === 'missed') Presets.System.notificationWarning();
        };
        return <Dot key={slot} slot={slot} state={state} readOnly={readOnly} label={labels} medName={med.name} onPress={cycle} />;
      })}
    </View>
  );
}

interface DotProps {
  slot: string;
  state: DoseState;
  readOnly: boolean;
  label: boolean;
  medName: string;
  onPress: () => void;
}

function Dot({ slot, state, readOnly, label, medName, onPress }: DotProps) {
  const look = LOOK[state];
  const scale = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  useEffect(() => {
    if (state === 'unmarked') return;
    scale.set(withSequence(withTiming(1.18, timing.exit), withTiming(1, timing.enter)));
  }, [state, scale]);
  const a11y = `${medName}, ${slot} dose: ${DOSE_LABEL[state]}`;
  const body = (
    <View className="items-center gap-0.5">
      <Animated.View style={pop} className={cn('size-7 items-center justify-center rounded-full', look.box)}>
        {look.icon ? <Icon name={look.icon} size={14} color={look.color} /> : null}
      </Animated.View>
      {label ? <Text className="text-xs text-muted">{slot}</Text> : null}
    </View>
  );
  if (readOnly)
    return (
      <View accessible accessibilityLabel={`${a11y}. Future day, read only.`} className="opacity-50">
        {body}
      </View>
    );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} accessibilityHint="Changes the mark for this dose" hitSlop={8} onPress={onPress} className="p-0.5">
      {body}
    </Pressable>
  );
}
