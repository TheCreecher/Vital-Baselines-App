import { useEffect, type ReactNode } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { applyPalette, Palette } from '@/constants/theme';
import { durations, easings } from '@/lib/motion';

const slideIn = SlideInDown.duration(durations.gentle).easing(easings.enter);
const slideOut = SlideOutDown.duration(durations.base).easing(easings.exit);

type OverlayFrameProps = {
  open: boolean;
  /** Android back: steps back inside the overlay, or closes it. */
  onBack: () => void;
  children: ReactNode;
};

/**
 * A full-screen Nutrition page drawn inside the main window (like Settings), so the theme and the
 * status bar stay right on Android. Sheets opened from it are ordinary Modals on top.
 */
export function OverlayFrame({ open, onBack, children }: OverlayFrameProps) {
  const { theme } = useUniwind();
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    const { remove: detach } = sub;
    return () => detach.call(sub);
  }, [open, onBack]);
  if (!open) return null;
  applyPalette(theme === 'light' ? 'light' : 'dark');
  return (
    <Animated.View entering={slideIn} exiting={slideOut} style={StyleSheet.absoluteFill}>
      <View key={theme} className="flex-1 bg-background pt-safe">
        {children}
      </View>
    </Animated.View>
  );
}

type OverlayHeaderProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** Shows a back chevron on the left instead of only the close button. */
  onBack?: () => void;
  closeLabel: string;
};

export function OverlayHeader({ title, subtitle, onClose, onBack, closeLabel }: OverlayHeaderProps) {
  return (
    <View className="flex-row items-center gap-3 px-5 pt-2 pb-3">
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full border border-border bg-surface">
          <Icon name="chevron-left" size={22} color={Palette.text} />
        </Pressable>
      ) : null}
      <View className="flex-1 gap-0.5">
        <Text className="text-2xl font-bold text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text className="text-xs text-muted">{subtitle}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} className="size-11 items-center justify-center rounded-full border border-border bg-surface">
        <Icon name="close" size={20} color={Palette.text} />
      </Pressable>
    </View>
  );
}
