import { useState } from 'react';
import type { ReactNode } from 'react';
import { Modal, Pressable as RNPressable, ScrollView, Text, View } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView, useKeyboardState } from 'react-native-keyboard-controller';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Extra room kept above the keyboard, for controls that sit below a text field. */
  keyboardRoom?: number;
  /**
   * Scroll a focused field above the keyboard. Turn off for a sheet whose field sits near the top:
   * the sheet already lifts above the keyboard, and scrolling as well hides the field on Android.
   */
  scrollToField?: boolean;
};

/** Bottom sheet used for every editor (meals, labs, meds, profile, targets). */
export function Sheet({ open, onClose, title, subtitle, children, footer, keyboardRoom = 0, scrollToField = true }: SheetProps) {
  const [footerHeight, setFooterHeight] = useState(0);
  const typing = useKeyboardState((k) => k.isVisible);
  // While typing, the buttons ride at the end of the content so the field keeps the whole visible area.
  const inline = typing && !!footer;
  const tail = inline ? <View className="gap-2 border-t border-border pt-3">{footer}</View> : null;
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end">
        <RNPressable accessibilityLabel="Close" className="absolute inset-0 bg-ink/70" onPress={onClose} />
        <View className="max-h-[88%] rounded-t-3xl border border-border bg-overlay">
          <View className="flex-row items-start gap-3 px-5 pt-5 pb-3">
            <View className="flex-1 gap-0.5">
              <Text className="text-lg font-semibold text-foreground">{title}</Text>
              {subtitle ? <Text className="text-xs text-muted">{subtitle}</Text> : null}
            </View>
            <Pressable accessibilityLabel="Close" onPress={onClose} className="size-8 rounded-full bg-inset items-center justify-center">
              <Icon name="close" size={16} color={Palette.muted} />
            </Pressable>
          </View>
          {scrollToField ? (
            <KeyboardAwareScrollView bottomOffset={(inline ? 0 : footerHeight) + 16 + keyboardRoom} keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-4 gap-4">
              {children}
              {tail}
            </KeyboardAwareScrollView>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-4 gap-4">
              {children}
              {tail}
            </ScrollView>
          )}
          {footer && !inline ? (
            <View onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)} className="border-t border-border px-5 pt-3 pb-safe-offset-4">{footer}</View>
          ) : (
            <View className="pb-safe-offset-2" />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
