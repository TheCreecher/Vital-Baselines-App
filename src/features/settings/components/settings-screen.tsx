import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, StyleSheet, Switch, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { applyPalette } from '@/constants/theme';
import { durations, easings } from '@/lib/motion';

import { Card } from '@/components/card';
import { FieldInput } from '@/components/field-input';
import { Icon, type IconName } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { type ThemeChoice, useThemeSwitch } from '@/components/theme-switch-host';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { useLogStore } from '@/features/log/store/log-store';
import { MICROS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { metricLabel } from '@/features/nutrition/utils/correction-memory';
import { usePrefsStore } from '@/features/prefs/store/prefs-store';
import { applyPurposeOn } from '@/features/settings/utils/purpose-effects';
import { ensureProfileID, useActiveProfile, useProfileStore } from '@/features/profile/store/profile-store';
import { loadSampleData, removeSampleData } from '@/features/seed/sample-data';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { legacyKeys } from '@/features/selection/utils/pick-catalog';
import { DEFAULT_APP_NAME, displayName, PURPOSES, useNoticeHidden, useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { diagnosticText } from '@/features/settings/utils/diagnostics';
import { cn } from '@/lib/cn';
import { confirmDelete } from '@/lib/confirm';
import { toggleAppLock } from '@/lib/lock';
import { trimNumber } from '@/lib/units';

type Category = 'Suggestion' | 'Update' | 'Bug fix';
const CATEGORIES: Category[] = ['Suggestion', 'Update', 'Bug fix'];
/** Left blank until the owner picks an inbox; the mail app then asks who to send to. */
const FEEDBACK_TO = 'support@vitalbaselines.com';

const slideIn = SlideInDown.duration(durations.gentle).easing(easings.enter);
const slideOut = SlideOutDown.duration(durations.base).easing(easings.exit);

/**
 * Drawn inside the main window rather than a Modal: an Android Modal is its own window, so the
 * status bar and native controls would keep the old theme while Settings is open.
 */
export function SettingsScreen() {
  const open = useUIStore((s) => s.settingsOpen);
  const close = useUIStore((s) => s.closeSettings);
  const { theme } = useUniwind();
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    const { remove: detach } = sub;
    return () => detach.call(sub);
  }, [open, close]);
  return open ? (
    <Animated.View entering={slideIn} exiting={slideOut} style={StyleSheet.absoluteFill}>
      <SettingsBody key={theme} onClose={close} />
    </Animated.View>
  ) : null;
}

function SettingsBody({ onClose }: { onClose: () => void }) {
  const { theme: resolved } = useUniwind();
  applyPalette(resolved === 'light' ? 'light' : 'dark');
  const s = useSettingsStore();
  const lockEnabled = usePrefsStore((p) => p.lockEnabled);
  const openSetup = useUIStore((u) => u.openSetup);
  const openNotice = useUIStore((u) => u.openNotice);
  const noticeHidden = useNoticeHidden();
  const openMetricPicker = useUIStore((u) => u.openMetricPicker);
  const openDailyForm = useUIStore((u) => u.openDailyForm);
  const switchTheme = useThemeSwitch();
  const [name, setName] = useState(s.appName);
  const [category, setCategory] = useState<Category>('Suggestion');
  const [message, setMessage] = useState('');

  const pickTheme = (t: ThemeChoice) => {
    s.setTheme(t);
    switchTheme(t);
  };

  const sendFeedback = async () => {
    const subject = `${displayName(s.appName)} feedback: ${category}`;
    const body = `${message.trim()}\n\n---\n${diagnosticText()}`;
    const url = `mailto:${FEEDBACK_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    try {
      await Linking.openURL(url);
      setMessage('');
    } catch {
      Alert.alert('No mail app found', `Email ${FEEDBACK_TO} from any device. Copy diagnostic info and paste it into the message.`);
    }
  };

  const copyDiagnostics = async () => {
    await Clipboard.setStringAsync(diagnosticText());
    Presets.System.notificationSuccess();
    Alert.alert('Copied', 'App version, device, theme, modules and entry counts. No health values are included.');
  };

  return (
    <View className="flex-1 bg-background pt-safe">
      <View className="flex-row items-center gap-3 border-b border-border px-5 pt-2 pb-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Close settings" onPress={onClose} className="size-11 items-center justify-center rounded-full border border-border bg-surface">
          <Icon name="close" size={20} color={Palette.text} />
        </Pressable>
        <Text className="flex-1 text-3xl font-bold text-foreground">Settings</Text>
      </View>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" className="flex-1" contentContainerClassName="px-5 pt-4 pb-safe-offset-4 gap-6">

        <Section title="App name">
          <Card className="gap-2">
            <FieldInput
              value={name}
              onChangeText={(t) => {
                setName(t);
                s.setAppName(t);
              }}
              placeholder={DEFAULT_APP_NAME}
            />
            <Text className="text-xs text-muted">Shown at the top of every tab and on your reports. Leave it blank to use {DEFAULT_APP_NAME}.</Text>
          </Card>
        </Section>

        <Section title="Appearance">
          <Card className="gap-3">
            <Segmented values={['light', 'dark', 'system'] as const} labels={['Light', 'Dark', 'System']} value={s.theme} onChange={pickTheme} />
            <Text className="text-xs text-muted">System follows your phone's light or dark setting.</Text>
          </Card>
        </Section>

        <Section title="What you track">
          <Card list>
            {PURPOSES.map((p) => {
              const on = s.purposes.includes(p.id);
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    if (!on) applyPurposeOn(p.id);
                    s.togglePurpose(p.id);
                  }}
                  className="flex-row items-center gap-3 py-3.5">
                  <Icon name={p.icon as IconName} size={22} color={on ? Palette.sky : Palette.dim} />
                  <View className="flex-1 gap-0.5">
                    <Text className="text-base text-foreground">{p.title}</Text>
                    <Text className="text-xs text-muted">{p.body}</Text>
                  </View>
                  <View className={cn('size-6 items-center justify-center rounded-md border', on ? 'border-accent bg-accent' : 'border-border')}>
                    {on ? <Icon name="check" size={16} color={Palette.onAccent} /> : null}
                  </View>
                </Pressable>
              );
            })}
            <ToggleRow label="Show steps" body="Adds a steps field to Training." value={s.showSteps} onChange={s.setShowSteps} />
          </Card>
          <Text className="px-1 text-xs text-muted">Turning a module off only hides it. Everything you logged stays and comes back when you turn it on.</Text>
        </Section>

        <Section title="Privacy">
          <Card list>
            <ToggleRow label="App lock" body="Ask for your fingerprint, face or passcode when the app opens and before exports." value={lockEnabled} onChange={(v) => void toggleAppLock(v)} />
            <ToggleRow
              label="Show opening notice on launch"
              body="The record-keeping, emergency, 988 and backup notice each time the app opens. Turning it off lasts until the next app update."
              value={!noticeHidden}
              onChange={(v) => s.setHideLaunchNotice(!v)}
            />
            <ListRow
              title="View opening notice"
              onPress={() => {
                onClose();
                openNotice();
              }}
            />
            <ListRow
              title="Choose tracked metrics"
              onPress={() => {
                onClose();
                seedSelection();
                openMetricPicker();
              }}
            />
            <ListRow
              title="Daily form"
              subtitle="Fields in the Daily Quick Log"
              onPress={() => {
                onClose();
                openDailyForm();
              }}
            />
            <ListRow
              title="Run setup again"
              onPress={() => {
                onClose();
                openSetup();
              }}
            />
          </Card>
        </Section>

        <CorrectionMemorySection />

        <SampleDataSection />

        <Section title="Feedback">
          <Card className="gap-3">
            <View className="flex-row flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === c }}
                  onPress={() => setCategory(c)}
                  className={cn('rounded-full px-4 py-2.5', category === c ? 'bg-segment' : 'bg-inset')}>
                  <Text className={cn('text-sm font-medium', category === c ? 'text-segment-foreground' : 'text-muted')}>{c}</Text>
                </Pressable>
              ))}
            </View>
            <FieldInput value={message} onChangeText={setMessage} multiline placeholder="What should change?" />
            <Text className="text-xs text-muted">Opens your mail app addressed to {FEEDBACK_TO}. Only the app version, phone model, theme, modules and entry counts are attached, never your health data.</Text>
            <Pressable
              accessibilityRole="button"
              isDisabled={!message.trim()}
              onPress={() => void sendFeedback()}
              className={cn('flex-row items-center justify-center gap-2 rounded-full bg-accent py-3.5', message.trim() ? null : 'opacity-50')}>
              <Icon name="email-outline" size={18} color={Palette.onAccent} />
              <Text className="text-base font-semibold text-on-accent">Send feedback</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => void copyDiagnostics()} className="flex-row items-center justify-center gap-2 rounded-full border border-border py-3.5">
              <Icon name="content-copy" size={18} color={Palette.sky} />
              <Text className="text-base font-medium text-accent">Copy diagnostic info</Text>
            </Pressable>
          </Card>
        </Section>

        <Disclaimer />
      </KeyboardAwareScrollView>
    </View>
  );
}

const isSample = (r: { id: string }) => r.id.startsWith('seed-');

/** Corrections remembered from review edits: what will be applied to matching lines next time. */
function CorrectionMemorySection() {
  const profile = useActiveProfile();
  const all = useNutritionStore((st) => st.corrections ?? []);
  const removeCorrection = useNutritionStore((st) => st.removeCorrection);
  const clearCorrections = useNutritionStore((st) => st.clearCorrections);
  const mine = all.filter((c) => c.profileID === profile.id);
  const active = mine.filter((c) => !c.quarantined).length;
  const quarantined = mine.length - active;

  const clear = () =>
    confirmDelete({
      title: 'Clear correction memory?',
      message: 'Values you corrected on review rows will no longer be applied to matching lines. Nothing already logged changes.',
      confirmLabel: 'Clear',
      onConfirm: () => clearCorrections(profile.id),
    });

  return (
    <Section title="Correction memory">
      <Card className="gap-3">
        <Text className="text-sm text-muted">
          {mine.length === 0
            ? 'When you change a value on a review row, the app can remember it and apply it to the same line next time. Nothing is remembered yet.'
            : `${active} correction${active === 1 ? '' : 's'} remembered for ${profile.name}${quarantined > 0 ? `, ${quarantined} set aside because they conflict` : ''}. Hold a row to delete it.`}
        </Text>
        {mine.length > 0 ? (
          <Card list>
            {mine.slice(0, 8).map((c) => (
              <ListRow
                key={c.id}
                title={`${metricLabel(c.canonicalKey)}: ${trimNumber(c.parsedValue, 2)} → ${trimNumber(c.editedValue, 2)} ${c.editedUnit}`}
                subtitle={`${c.quarantined ? 'Set aside · ' : ''}“${c.rawSnippet.trim()}”`}
                onLongPress={() =>
                  confirmDelete({
                    title: 'Delete this correction?',
                    message: 'Matching lines will read as they did before.',
                    onConfirm: () => removeCorrection(c.id),
                  })
                }
              />
            ))}
          </Card>
        ) : null}
        {mine.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={clear} className="flex-row items-center justify-center gap-2 rounded-full border border-rose py-3.5">
            <Icon name="delete-outline" size={18} color={Palette.rose} />
            <Text className="text-base font-medium text-rose">Clear correction memory</Text>
          </Pressable>
        ) : null}
      </Card>
    </Section>
  );
}

/** Opt-in demo rows for trying the charts. Never loaded on its own; every row is removable. */
function SampleDataSection() {
  const profile = useActiveProfile();
  const hasSample = [
    useLogStore((st) => st.entries.some(isSample)),
    useNutritionStore((st) => st.meals.some(isSample)),
    useLabsStore((st) => st.results.some(isSample) || st.meds.some(isSample)),
  ].some(Boolean);

  const load = () =>
    Alert.alert('Load sample demo data?', `Adds 90 days of made-up vitals, meals, labs and medications to ${profile.name} so you can try the charts. You can remove all of it here.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Load sample',
        onPress: () => {
          loadSampleData(ensureProfileID());
          Presets.System.notificationSuccess();
        },
      },
    ]);

  const clear = () =>
    confirmDelete({
      title: 'Remove sample data?',
      message: 'Only the sample rows are removed. Anything you entered yourself stays.',
      confirmLabel: 'Remove sample',
      onConfirm: removeSampleData,
    });

  return (
    <Section title="Sample data">
      <Card className="gap-3">
        <Text className="text-sm text-muted">
          {hasSample ? 'Sample demo data is loaded. It is marked as sample and kept apart from what you enter.' : 'Your app starts empty. Load made-up demo data to see how the charts and reports look.'}
        </Text>
        {hasSample ? (
          <Pressable accessibilityRole="button" onPress={clear} className="flex-row items-center justify-center gap-2 rounded-full border border-rose py-3.5">
            <Icon name="delete-outline" size={18} color={Palette.rose} />
            <Text className="text-base font-medium text-rose">Remove sample data</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={load} className="flex-row items-center justify-center gap-2 rounded-full border border-border py-3.5">
            <Icon name="database-plus-outline" size={18} color={Palette.sky} />
            <Text className="text-base font-medium text-accent">Load sample demo data</Text>
          </Pressable>
        )}
      </Card>
    </Section>
  );
}

function ToggleRow({ label, body, value, onChange }: { label: string; body: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View className="flex-row items-center gap-3 py-3.5">
      <View className="flex-1 gap-0.5">
        <Text className="text-base text-foreground">{label}</Text>
        <Text className="text-xs text-muted">{body}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: Palette.sky, false: Palette.inset }}
        thumbColor={Palette.white}
        ios_backgroundColor={Palette.inset}
      />
    </View>
  );
}

export function Disclaimer() {
  return (
    <View className="flex-row gap-3 rounded-2xl border border-amber bg-inset p-4">
      <Icon name="shield-alert-outline" size={22} color={Palette.amber} />
      <View className="flex-1 gap-1">
        <Text className="text-sm font-semibold text-foreground">Not a medical device</Text>
        <Text className="text-xs text-muted">
          This app stores the numbers you type in and shows them back to you. It does not diagnose, treat or advise on any condition or medication. Ranges are reference labels you can edit. Talk to your clinician about what your results mean.
        </Text>
      </View>
    </View>
  );
}

/** Profiles made before the picker existed show everything; their first picker visit ticks everything they could see. */
function seedSelection() {
  const { activeProfileID } = useProfileStore.getState();
  const store = useSelectionStore.getState();
  if (store.byProfile[activeProfileID]) return;
  const micros = [...MICROS, ...useNutritionStore.getState().customMicros.filter((m) => m.profileID === activeProfileID)];
  store.setKeys(activeProfileID, legacyKeys(activeProfileID, useSettingsStore.getState().purposes, useLogStore.getState().customFields, useLabsStore.getState().customMarkers, micros));
}
