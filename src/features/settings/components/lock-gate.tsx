import { useEffect } from 'react';
import { AppState, Modal, Text, View } from 'react-native';
import { useUniwind } from 'uniwind';

import { applyPalette } from '@/constants/theme';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { usePrefsStore } from '@/features/prefs/store/prefs-store';
import { displayName, useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { authenticate, isAuthenticating } from '@/lib/lock';

/** Covers the whole app until the phone confirms the owner, on launch and every return from the background. */
export function LockGate() {
  const { theme: resolved } = useUniwind();
  applyPalette(resolved === 'light' ? 'light' : 'dark');
  const lockEnabled = usePrefsStore((s) => s.lockEnabled);
  const unlocked = useUIStore((s) => s.unlocked);
  const setUnlocked = useUIStore((s) => s.setUnlocked);
  const appName = useSettingsStore((s) => s.appName);
  const locked = lockEnabled && !unlocked;

  const tryUnlock = async () => {
    const ok = await authenticate(`Unlock ${displayName(appName)}`);
    if (ok) setUnlocked(true);
  };

  useEffect(() => {
    if (!lockEnabled) return;
    if (!useUIStore.getState().unlocked) void tryUnlock();
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'background' || isAuthenticating()) return;
      useUIStore.getState().setUnlocked(false);
    });
    return () => {
      const { remove: detach } = sub;
      detach.call(sub);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockEnabled]);

  useEffect(() => {
    if (!lockEnabled) setUnlocked(true);
  }, [lockEnabled, setUnlocked]);

  return (
    <Modal visible={locked} animationType="none" onRequestClose={() => undefined} statusBarTranslucent>
      <View className="flex-1 items-center justify-center gap-6 bg-background px-8">
        <View className="size-20 items-center justify-center rounded-3xl bg-inset">
          <Icon name="lock" size={40} color={Palette.sky} />
        </View>
        <View className="items-center gap-2">
          <Text className="text-center text-2xl font-bold text-foreground">{displayName(appName)} is locked</Text>
          <Text className="text-center text-base text-muted">Your health records stay hidden until your phone confirms it is you.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => void tryUnlock()} className="w-full items-center rounded-full bg-accent py-4">
          <Text className="text-base font-semibold text-on-accent">Unlock</Text>
        </Pressable>
      </View>
    </Modal>
  );
}
