import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { cn } from '@/lib/cn';
import { timing } from '@/lib/motion';

/**
 * The app's signature moment: a fill sweeps across the button, the icon turns into a check
 * and the label reads "Entry saved", with a success haptic.
 */
type Props = {
  onSave: () => boolean;
  disabled?: boolean;
  label?: string;
  savedLabel?: string;
  accessibilityLabel?: string;
};

export function SaveEntryButton({ onSave, disabled, label = 'Save entry', savedLabel = 'Entry saved', accessibilityLabel }: Props) {
  const progress = useSharedValue(0);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const id = setTimeout(() => setSaved(false), 1800);
    return () => clearTimeout(id);
  }, [saved]);

  const off = !saved && Boolean(disabled);
  const sweep = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%`, opacity: progress.get() > 0 ? 1 : 0 }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? savedLabel : (accessibilityLabel ?? label)}
      // While "saved" shows, the button keeps full strength even though the draft it saved is now empty.
      isDisabled={off}
      accessibilityState={{ disabled: off }}
      onPress={() => {
        if (saved) return;
        if (!onSave()) return;
        progress.set(0);
        progress.set(withSequence(withTiming(1, timing.draw), withDelay(900, withTiming(0, timing.exit))));
        Presets.System.notificationSuccess();
        setSaved(true);
      }}
      className={cn('overflow-hidden rounded-full bg-accent', off ? 'opacity-40' : null)}>
      <Animated.View className="absolute bottom-0 left-0 top-0 bg-white/30" style={sweep} />
      <View className="flex-row items-center justify-center gap-2 py-3">
        <Icon name={saved ? 'check-circle' : 'content-save'} size={20} color={Palette.onAccent} />
        <Text className="text-base font-semibold text-on-accent">{saved ? savedLabel : label}</Text>
      </View>
    </Pressable>
  );
}
