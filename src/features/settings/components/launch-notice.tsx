import { useEffect, useState } from 'react';
import { Modal, ScrollView, Switch, Text, View } from 'react-native';
import { useUniwind } from 'uniwind';

import { Icon, type IconName } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { pressHaptic } from '@/components/pressable';
import { applyPalette, Palette } from '@/constants/theme';
import { useProfileStore } from '@/features/profile/store/profile-store';
import { displayName, useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';

/** Wait after setup closes: iOS presents one Modal at a time, so opening the notice during setup's fade left an invisible Modal swallowing every touch. */
const AFTER_SETUP_MS = 500;

const POINTS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'cellphone-lock',
    title: 'Your data stays on this phone',
    body: '100% of what you enter is saved in a local database on this device. There is no server and no cloud copy, and nobody, including the developer, can see or reach it.',
  },
  {
    icon: 'backup-restore',
    title: 'No recovery without your own backup',
    body: 'If this phone is lost, wiped or broken, your history is gone unless you saved a JSON backup yourself. Make one from the Reports tab and keep it somewhere safe.',
  },
  {
    icon: 'calculator-variant-outline',
    title: 'A logbook and calculator, not medical advice',
    body: 'This app stores the numbers you type and does plain arithmetic on them. It does not give medical advice, diagnose or treat anything. Talk to your clinician about your results.',
  },
];

/** Privacy and data notice shown on every launch until "I Understand"; reopenable from Settings. */
export function LaunchNotice() {
  const { theme } = useUniwind();
  applyPalette(theme === 'light' ? 'light' : 'dark');
  const hide = useSettingsStore((s) => s.hideLaunchNotice);
  const setHide = useSettingsStore((s) => s.setHideLaunchNotice);
  const appName = useSettingsStore((s) => s.appName);
  const acked = useUIStore((s) => s.noticeAcked);
  const reopened = useUIStore((s) => s.noticeOpen);
  const ack = useUIStore((s) => s.ackNotice);
  const onboarded = useSettingsStore((s) => s.onboarded);
  const hasProfile = useProfileStore((s) => s.profiles.length > 0);
  const setupOpen = useUIStore((s) => s.setupOpen);
  const metricsPending = useSettingsStore((s) => s.metricsPending);
  const setupVisible = !onboarded || !hasProfile || setupOpen || metricsPending;
  const [clear, setClear] = useState(!setupVisible);
  useEffect(() => {
    if (setupVisible) {
      setClear(false);
      return;
    }
    const t = setTimeout(() => setClear(true), AFTER_SETUP_MS);
    return () => clearTimeout(t);
  }, [setupVisible]);
  const visible = clear && !setupVisible && (reopened || (!hide && !acked));
  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View className="flex-1 justify-center bg-ink/80 px-4 pt-safe-offset-4 pb-safe-offset-4">
        <View className="max-h-full gap-4 rounded-3xl border border-border bg-overlay p-5">
          <View className="flex-row items-center gap-3">
            <Icon name="shield-check-outline" size={26} color={Palette.sky} />
            <View className="flex-1">
              <Text className="text-lg font-semibold text-foreground">Before you start</Text>
              <Text className="text-xs text-muted">How {displayName(appName)} handles your data</Text>
            </View>
          </View>
          <ScrollView contentContainerClassName="gap-4" className="shrink">
            {POINTS.map((p) => (
              <View key={p.title} className="flex-row gap-3">
                <Icon name={p.icon} size={20} color={Palette.sky} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-sm font-semibold text-foreground">{p.title}</Text>
                  <Text className="text-sm text-muted">{p.body}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
          <View className="flex-row items-center gap-3 rounded-2xl bg-inset px-4 py-3">
            <Text className="flex-1 text-sm text-foreground">{"Don't show again on launch"}</Text>
            <Switch
              accessibilityLabel="Don't show again on launch"
              value={hide}
              onValueChange={setHide}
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
              ack();
            }}
          />
        </View>
      </View>
    </Modal>
  );
}
