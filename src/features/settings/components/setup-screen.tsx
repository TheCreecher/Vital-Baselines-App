import { useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';
import { useUniwind } from 'uniwind';

import { applyPalette } from '@/constants/theme';

import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { Disclaimer } from '@/features/settings/components/settings-screen';
import type { Purpose } from '@/features/settings/types/settings-state';
import { displayName, PURPOSES, useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { cn } from '@/lib/cn';

const MODES = [
  { icon: 'lightning-bolt', title: 'Fast daily / shift log', body: 'Vitals, sleep, fasting and energy in under a minute.' },
  { icon: 'tape-measure', title: 'Full body & tailor audit', body: 'Every tape measurement, both sides.' },
  { icon: 'weather-night', title: 'Sleep apnea & PAP check', body: 'AHI, pressures, leak and usage from your report.' },
  { icon: 'flask-outline', title: 'Lab panel entry', body: 'CMP, lipids, A1c and more, with your own ranges.' },
];

/** First-launch purpose picker. Shown until finished or skipped; Settings can reopen it. */
export function SetupScreen() {
  const onboarded = useSettingsStore((s) => s.onboarded);
  const setupOpen = useUIStore((s) => s.setupOpen);
  const visible = !onboarded || setupOpen;
  const close = useUIStore((s) => s.closeSetup);
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={close} statusBarTranslucent>
      {visible ? <SetupBody onDone={close} /> : null}
    </Modal>
  );
}

function SetupBody({ onDone }: { onDone: () => void }) {
  const { theme: resolved } = useUniwind();
  applyPalette(resolved === 'light' ? 'light' : 'dark');
  const current = useSettingsStore((s) => s.purposes);
  const appName = useSettingsStore((s) => s.appName);
  const finish = useSettingsStore((s) => s.finishOnboarding);
  const [picked, setPicked] = useState<Purpose[]>(current);

  const toggle = (p: Purpose) => setPicked(picked.includes(p) ? picked.filter((x) => x !== p) : [...picked, p]);
  const done = (list: Purpose[]) => {
    Presets.System.notificationSuccess();
    finish(list);
    onDone();
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-safe-offset-4 pb-6 gap-6">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-sm font-semibold uppercase tracking-wider text-accent">{displayName(appName)}</Text>
          <Pressable accessibilityRole="button" onPress={() => done(current)} className="rounded-full px-4 py-2.5">
            <Text className="text-base font-medium text-muted">Skip</Text>
          </Pressable>
        </View>
        <View className="gap-2">
          <Text className="text-3xl font-bold text-foreground">What are you tracking?</Text>
          <Text className="text-base text-muted">Pick one or more. Only those modules show up, and you can change this any time in Settings without losing data.</Text>
        </View>
        <View className="gap-3">
          {PURPOSES.map((p) => {
            const on = picked.includes(p.id);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(p.id)}
                className={cn('flex-row items-center gap-4 rounded-xl border p-4', on ? 'border-accent bg-inset' : 'border-border bg-field')}>
                <View className={cn('size-12 items-center justify-center rounded-2xl', on ? 'bg-accent' : 'bg-inset')}>
                  <Icon name={p.icon as IconName} size={24} color={on ? Palette.onAccent : Palette.muted} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-base font-semibold text-foreground">{p.title}</Text>
                  <Text className="text-sm text-muted">{p.body}</Text>
                </View>
                <Icon name={on ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={24} color={on ? Palette.sky : Palette.dim} />
              </Pressable>
            );
          })}
        </View>
        <View className="gap-3">
          <Text className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Quick logging modes on the Log tab</Text>
          {MODES.map((m) => (
            <View key={m.title} className="flex-row items-center gap-3 px-1">
              <Icon name={m.icon as IconName} size={20} color={Palette.violet} />
              <View className="flex-1">
                <Text className="text-sm font-medium text-foreground">{m.title}</Text>
                <Text className="text-xs text-muted">{m.body}</Text>
              </View>
            </View>
          ))}
        </View>
        <Disclaimer />
      </ScrollView>
      <View className="border-t border-border px-5 pt-3 pb-safe-offset-4">
        <Pressable
          accessibilityRole="button"
          isDisabled={picked.length === 0}
          onPress={() => done(picked)}
          className={cn('items-center rounded-full bg-accent py-4', picked.length ? null : 'opacity-50')}>
          <Text className="text-base font-semibold text-on-accent">{picked.length ? 'Start tracking' : 'Pick at least one'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
