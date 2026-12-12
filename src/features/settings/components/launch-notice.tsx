import { useState } from 'react';
import { Linking, Modal, Platform, ScrollView, Switch, Text, View } from 'react-native';
import { useUniwind } from 'uniwind';

import { Icon, type IconName } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { pressHaptic } from '@/components/pressable';
import { applyPalette, Palette } from '@/constants/theme';
import { displayName, useNoticeDue, useNoticeHidden, useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { APP_VERSION } from '@/lib/app-version';

type Point = { icon: IconName; color: string; title: string; body: string };

const dial = (url: string) => {
  pressHaptic();
  void Linking.openURL(url).catch(() => undefined);
};

/**
 * The opening notice, shown on every launch before setup and before the app, until "I Understand".
 * "Don't show again" lasts for this version and build only, so it reappears after each update.
 * Reopenable from Settings.
 */
export function LaunchNotice() {
  const { theme } = useUniwind();
  applyPalette(theme === 'light' ? 'light' : 'dark');
  const due = useNoticeDue();
  const reopened = useUIStore((s) => s.noticeOpen);
  const visible = due || reopened;
  if (!visible) return null;
  return <NoticeBody />;
}

function NoticeBody() {
  const appName = displayName(useSettingsStore((s) => s.appName));
  const hidden = useNoticeHidden();
  const setHide = useSettingsStore((s) => s.setHideLaunchNotice);
  const ack = useUIStore((s) => s.ackNotice);
  const [skip, setSkip] = useState(hidden);

  const top: Point = {
    icon: 'notebook-outline',
    color: Palette.sky,
    title: 'Personal record-keeping only',
    body: `${appName} records, organizes, charts and prepares information you enter. It is not a medical device and does not give medical advice. It is not for diagnosing, treating, curing or preventing any condition.`,
  };
  const local: Point = {
    icon: 'cellphone-lock',
    color: Palette.mint,
    title: 'Stays on this phone',
    body: 'Your records are saved only on this device, with no cloud account needed. Export a JSON backup before each update (Reports > Export JSON) and keep it somewhere safe.',
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View className="flex-1 justify-center bg-ink/80 px-4 pt-safe-offset-4 pb-safe-offset-4">
        <View className="max-h-full gap-4 rounded-3xl border border-border bg-overlay p-5">
          <View className="flex-row items-center gap-3">
            <Icon name="shield-check-outline" size={26} color={Palette.sky} />
            <View className="flex-1">
              <Text className="text-lg font-semibold text-foreground">Before you start</Text>
              <Text className="text-xs text-muted">
                {appName} {APP_VERSION}
              </Text>
            </View>
          </View>
          <ScrollView contentContainerClassName="gap-4" className="shrink">
            <PointRow p={top} />

            <View className="gap-3 rounded-2xl border border-rose/50 bg-rose/10 p-4">
              <View className="flex-row gap-3">
                <Icon name="alarm-light-outline" size={20} color={Palette.rose} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-sm font-semibold text-foreground">In a medical emergency, call 911</Text>
                  <Text className="text-sm text-muted">Call 911 or your local emergency number right away. This app cannot help in an emergency.</Text>
                </View>
              </View>
              <MintButton label="Call 911" icon="phone" variant="ghost" onPress={() => dial('tel:911')} />
            </View>

            <View className="gap-3 rounded-2xl border border-violet/50 bg-violet/10 p-4">
              <View className="flex-row gap-3">
                <Icon name="hand-heart-outline" size={20} color={Palette.violet} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-sm font-semibold text-foreground">Feeling hopeless, overwhelmed or alone?</Text>
                  <Text className="text-sm text-muted">
                    Call or text 988, the U.S. Suicide & Crisis Lifeline. It is free and confidential. Help is available, and you are still wanted and needed.
                  </Text>
                </View>
              </View>
              <View className="flex-row gap-2">
                <MintButton label="Call 988" icon="phone" variant="ghost" onPress={() => dial('tel:988')} className="flex-1" />
                <MintButton label="Text 988" icon="message-text-outline" variant="ghost" onPress={() => dial('sms:988')} className="flex-1" />
              </View>
            </View>

            <PointRow p={local} />
            {Platform.OS === 'android' ? (
              <PointRow
                p={{
                  icon: 'text-recognition',
                  color: Palette.amber,
                  title: 'Scan label on Android',
                  body: "Scan label reads photos with Google's ML Kit, built into the app. ML Kit sends Google usage and performance metrics, as described on the Scan label screen.",
                }}
              />
            ) : null}
          </ScrollView>
          <View className="flex-row items-center gap-3 rounded-2xl bg-inset px-4 py-3">
            <View className="flex-1 gap-0.5">
              <Text className="text-sm text-foreground">{"Don't show again"}</Text>
              <Text className="text-xs text-muted">Until the next app update</Text>
            </View>
            <Switch
              accessibilityLabel="Don't show again until the next app update"
              value={skip}
              onValueChange={setSkip}
              trackColor={{ true: Palette.sky, false: Palette.border }}
              thumbColor={Palette.white}
              ios_backgroundColor={Palette.border}
            />
          </View>
          <MintButton
            label="I Understand"
            icon="check"
            onPress={() => {
              pressHaptic();
              setHide(skip);
              ack();
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

function PointRow({ p }: { p: Point }) {
  return (
    <View className="flex-row gap-3">
      <Icon name={p.icon} size={20} color={p.color} />
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-semibold text-foreground">{p.title}</Text>
        <Text className="text-sm text-muted">{p.body}</Text>
      </View>
    </View>
  );
}
