import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { DateBar } from '@/components/date-bar';
import { DisclaimerFooter } from '@/components/disclaimer-footer';
import { Icon, IconBadge, type IconName } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { Pressable } from '@/components/pressable';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { DoseCard } from '@/features/doses/components/dose-card';
import { AddNodeSheet } from '@/features/log/components/add-node-sheet';
import { QuickLogSheet } from '@/features/log/components/quick-log-sheet';
import { RecentEntriesCard } from '@/features/log/components/recent-entries-card';
import { SessionContextCard } from '@/features/log/components/session-context-card';
import { useLogScreen } from '@/features/log/hooks/use-log-screen';
import { useLogStore } from '@/features/log/store/log-store';
import type { LogEntry, SectionID } from '@/features/log/types/log';
import { measureDue } from '@/features/log/utils/cadence';
import { SECTION_HOME } from '@/features/log/utils/catalog';
import { draftDay } from '@/features/log/utils/day-totals';
import { QUICK_FORMS, QUICK_HUBS, type QuickFormID } from '@/features/log/utils/quick-forms';
import { JournalCard } from '@/features/mind/components/journal-card';
import { CrisisCardHost } from '@/features/mind/components/crisis-card-host';
import { useSectionVisible } from '@/features/selection/hooks/use-section-visible';
import { useSelection } from '@/features/selection/store/selection-store';
import { useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { OuraCard } from '@/features/wearables/components/oura-card';
import { useToday } from '@/hooks/use-today';
import { dayKey } from '@/lib/dates';
import { fadeIn } from '@/lib/motion';

const PAP_KEYS = ['pap_usage', 'ahi'];

/** A PAP night counts once any PAP reading is saved for today or last night. */
function papDue(entries: LogEntry[], now: number): boolean {
  const today = dayKey(now);
  const yesterday = dayKey(now - 86_400_000);
  return !entries.some((e) => {
    const d = dayKey(e.measuredAt);
    return (d === today || d === yesterday) && PAP_KEYS.some((k) => e.values[k] !== undefined);
  });
}

export default function LogScreen() {
  const { profile, entries, draft, now, lastMeal, saveForm, celebrate, dismissCelebrate } = useLogScreen();
  const purposes = useSettingsStore((s) => s.purposes);
  const sel = useSelection();
  const mindVisible = useSectionVisible('mind');
  const apneaVisible = useSectionVisible('apnea');
  const bodyVisible = useSectionVisible('body');
  const edemaVisible = useSectionVisible('edema');
  const wearableVisible = useSectionVisible('wearable');
  const openDailyForm = useUIStore((s) => s.openDailyForm);
  const focusSection = useUIStore((s) => s.focusSection);
  const setFocusSection = useUIStore((s) => s.setFocusSection);
  const measureCadence = useLogStore((s) => s.measureCadence[profile.id] ?? 'monthly');
  const today = useToday();
  const [form, setForm] = useState<QuickFormID | null>(null);
  const [nodeOpen, setNodeOpen] = useState(false);

  // A Dashboard tile or a chart asks Log for one section: open the form that holds it now.
  useEffect(() => {
    if (!focusSection) return;
    setFocusSection(null);
    const home = SECTION_HOME[focusSection as SectionID];
    if (home.form) {
      setForm(home.form);
      return;
    }
    router.navigate(home.route);
  }, [focusSection, setFocusSection]);

  const mentalOn = purposes.includes('mental');
  const showSession = sel.active ? sel.keys.some((k) => k.startsWith('session:')) : purposes.includes('health');
  // Selections saved before the Journal pick existed don't list it, so a tracked mind metric shows it too.
  const showJournal = mentalOn && (sel.isOn('mind:journal') || mindVisible);
  const due = measureDue(entries, measureCadence, now);
  const dots: Partial<Record<QuickFormID, boolean>> = {
    body: bodyVisible && (due.state === 'overdue' || due.state === 'never'),
    general: apneaVisible && papDue(entries, now),
  };
  const forms = QUICK_FORMS.filter((f) => (f.id !== 'mind' || (mentalOn && mindVisible)) && (f.id !== 'edema' || bodyVisible || edemaVisible));
  const visibleIDs = new Set(forms.map((f) => f.id));
  const hubs = QUICK_HUBS.map((h) => ({ ...h, forms: h.forms.filter((id) => visibleIDs.has(id)) })).filter((h) => h.forms.length > 0);

  return (
    <KeyboardAwareScrollView
      bottomOffset={96}
      className="flex-1 bg-background"
      contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5"
      keyboardShouldPersistTaps="handled">
      <TopBar />
      <View className="gap-1 px-1">
        <Text className="text-2xl font-bold text-foreground">Log</Text>
        <Text className="text-sm text-lavender">Pick a form, fill in what you have, save. Blank fields are never saved.</Text>
      </View>

      <DateBar />

      <View className="gap-2.5">
        {hubs.map((hub) => (
          <View key={hub.id} className="gap-2">
            <View className="flex-row items-center gap-2.5 px-1">
              <IconBadge icon={hub.icon as IconName} tint={hub.tint} size="sm" />
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-semibold text-foreground">{hub.title}</Text>
                <Text className="text-xs text-muted" numberOfLines={1}>
                  {hub.subtitle}
                </Text>
              </View>
            </View>
            <Card list>
              {hub.forms.map((id) => {
                const f = QUICK_FORMS.find((x) => x.id === id);
                if (!f) return null;
                const dot = dots[f.id] ?? false;
                return (
                  <ListRow
                    key={f.id}
                    title={f.title}
                    subtitle={f.subtitle}
                    left={<IconBadge icon={f.icon as IconName} tint={f.tint} size="sm" />}
                    right={dot ? <View className="size-2 rounded-full bg-amber" /> : undefined}
                    onPress={() => setForm(f.id)}
                  />
                );
              })}
            </Card>
          </View>
        ))}
      </View>

      <RecentEntriesCard entries={entries} />

      {celebrate ? (
        <Animated.View entering={fadeIn}>
          <Card compact className="flex-row items-center gap-3 border-mint px-3">
            <Icon name="fire" size={24} color={Palette.mint} />
            <View className="flex-1">
              <Text className="text-sm font-semibold text-mint">{celebrate}-day logging streak</Text>
              <Text className="text-xs text-muted">A week of check-ins in a row. Charts get sharper with every one.</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={dismissCelebrate} className="p-1">
              <Icon name="close" size={16} color={Palette.muted} />
            </Pressable>
          </Card>
        </Animated.View>
      ) : null}

      {showSession ? <SessionContextCard draft={draft} entries={entries} profileID={profile.id} now={now} lastMealAt={lastMeal} /> : null}
      <DoseCard profileID={profile.id} day={draftDay(draft.measuredAt, now)} today={today} />
      {wearableVisible ? <OuraCard profileID={profile.id} /> : null}
      {showJournal ? <JournalCard profileID={profile.id} /> : null}
      <CrisisCardHost profileID={profile.id} />
      <DisclaimerFooter />

      <QuickLogSheet
        form={form}
        onClose={() => setForm(null)}
        onSave={saveForm}
        measuredAt={draft.measuredAt}
        onAddNode={() => {
          setForm(null);
          setNodeOpen(true);
        }}
        onEditDailyForm={() => {
          setForm(null);
          openDailyForm();
        }}
      />
      <AddNodeSheet open={nodeOpen} onClose={() => setNodeOpen(false)} profileID={profile.id} />
    </KeyboardAwareScrollView>
  );
}
