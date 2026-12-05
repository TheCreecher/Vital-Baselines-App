import type { ReactNode } from 'react';
import { Modal, Pressable as RNPressable, Text, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';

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
};

/** Bottom sheet used for every editor (meals, labs, meds, profile, targets). */
export function Sheet({ open, onClose, title, subtitle, children, footer }: SheetProps) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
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
          <KeyboardAwareScrollView
            bottomOffset={footer ? 140 : 24}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="px-5 pb-4 gap-4">
            {children}
          </KeyboardAwareScrollView>
          {footer ? (
            <KeyboardStickyView>
              <View className="border-t border-border bg-overlay px-5 pt-3 pb-safe-offset-4">{footer}</View>
            </KeyboardStickyView>
          ) : (
            <View className="pb-safe-offset-2" />
          )}
        </View>
      </View>
    </Modal>
  );
}
