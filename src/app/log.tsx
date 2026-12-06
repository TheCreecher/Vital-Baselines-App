import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Icon, type IconName } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { LabPanelsCard } from '@/features/exams/components/lab-panels-card';
import { RxSummaryCard } from '@/features/exams/components/rx-summary-card';
import { MeasureCadenceCard } from '@/features/log/components/measure-cadence-card';
import { PapSummaryCard } from '@/features/log/components/pap-summary-card';
import { SaveEntryButton } from '@/features/log/components/save-entry-button';
import { SectionDrawer } from '@/features/log/components/section-drawer';
import { SessionContextCard } from '@/features/log/components/session-context-card';
import { AddNodeSheet } from '@/features/log/components/add-node-sheet';
import { useLogScreen } from '@/features/log/hooks/use-log-screen';
import { useLogStore } from '@/features/log/store/log-store';
import type { Cadence, SectionID, Tier } from '@/features/log/types/log';
import { measureDue } from '@/features/log/utils/cadence';
import { CADENCE_SECTIONS, sectionByID } from '@/features/log/utils/catalog';
import { useSectionVisible } from '@/features/selection/hooks/use-section-visible';
import { useSelection } from '@/features/selection/store/selection-store';
import { SECTION_PURPOSE, sectionKeys } from '@/features/selection/utils/pick-catalog';
import { DoseCard } from '@/features/doses/components/dose-card';
import { draftDay } from '@/features/log/utils/day-totals';
import { useToday } from '@/hooks/use-today';
import { JournalCard } from '@/features/mind/components/journal-card';
import { OuraCard } from '@/features/wearables/components/oura-card';
import { useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import type { Purpose } from '@/features/settings/types/settings-state';
import { cn } from '@/lib/cn';
import { fadeIn } from '@/lib/motion';

interface QuickMode {
  id: string;
  label: string;
  icon: string;
  cadence: Cadence;
  open: SectionID | null;
  tier: Tier;
  needs: Purpose[];
}

/** Sections that stay hidden while their purpose is off, even if their metrics are picked. */
const PURPOSE_GATED: SectionID[] = ['mind'];

const MODES: QuickMode[] = [
  { id: 'fast', label: 'Fast daily / shift log', icon: 'lightning-bolt', cadence: 'daily', open: 'vitals', tier: 'core', needs: ['health', 'fitness'] },
  { id: 'body', label: 'Full body & tailor audit', icon: 'tape-measure', cadence: 'periodic', open: 'body', tier: 'expanded', needs: ['tailoring', 'fitness'] },
  { id: 'pap', label: 'Sleep apnea & PAP check', icon: 'weather-night', cadence: 'periodic', open: 'apnea', tier: 'core', needs: ['health'] },
  { id: 'mind', label: 'Mood & behavior check-in', icon: 'head-heart-outline', cadence: 'daily', open: 'mind', tier: 'core', needs: ['mental'] },
  { id: 'labs', label: 'Lab panel entry', icon: 'flask-outline', cadence: 'exams', open: null, tier: 'core', needs: ['labs'] },
];

export default function LogScreen() {
  const { profile, entries, draft, now, lastMeal, hasData, save, saveSection, sectionHasData, celebrate, dismissCelebrate } = useLogScreen();
  const purposes = useSettingsStore((s) => s.purposes);
  const sel = useSelection();
  const mindVisible = useSectionVisible('mind');
  const customFields = useLogStore((s) => s.customFields);
  const openPicker = useUIStore((s) => s.openMetricPicker);
  const allowed = (id: SectionID) => {
    if (PURPOSE_GATED.includes(id) && !SECTION_PURPOSE[id].some((p) => purposes.includes(p))) return false;
    if (sel.active) return sectionKeys(id, profile.id, customFields).some((k) => sel.isOn(k));
    return SECTION_PURPOSE[id].some((p) => purposes.includes(p));
  };
  const labKeys = sel.keys.some((k) => k === 'lab:quick' || k.startsWith('panel:'));
  const hasLabs = sel.active ? allowed('vision') || labKeys : purposes.includes('labs');
  const showSession = sel.active ? sel.keys.some((k) => k.startsWith('session:')) : purposes.includes('health');
  const daily = CADENCE_SECTIONS.daily.filter(allowed);
  // Selections saved before the Journal pick existed don't list it, so a tracked mind metric shows it too.
  const showJournal = purposes.includes('mental') && (sel.isOn('mind:journal') || mindVisible);
  const periodic = CADENCE_SECTIONS.periodic.filter(allowed);
  const tabs = (
    [
      { id: 'daily', show: daily.length > 0 || showSession || showJournal },
      { id: 'periodic', show: periodic.length > 0 },
      { id: 'exams', show: hasLabs },
    ] as const
  ).filter((t) => t.show);
  const [picked, setCadence] = useState<Cadence>(tabs[0]?.id ?? 'daily');
  const cadence: Cadence = tabs.some((t) => t.id === picked) ? picked : (tabs[0]?.id ?? 'daily');
  const [nodeOpen, setNodeOpen] = useState(false);
  const [mode, setMode] = useState<{ id: string; open: SectionID | null; tier: Tier; n: number } | null>(null);
  const modes = MODES.filter((m) => {
    if (!sel.active) return m.needs.some((p) => purposes.includes(p));
    if (m.open) return allowed(m.open);
    return labKeys;
  });
  const focusSection = useUIStore((s) => s.focusSection);
  const setFocusSection = useUIStore((s) => s.setFocusSection);
  const today = useToday();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const scrollToFocus = useRef(false);
  // A Dashboard quick-log tile asks Log to open one section.
  useEffect(() => {
    if (!focusSection) return;
    setFocusSection(null);
    scrollToFocus.current = true;
    const quick = MODES.find((m) => m.open === focusSection);
    const home = (Object.keys(CADENCE_SECTIONS) as Cadence[]).find((c) => (CADENCE_SECTIONS[c] as readonly SectionID[]).includes(focusSection));
    setCadence(quick?.cadence ?? home ?? 'daily');
    setMode((prev) => ({ id: quick?.id ?? `focus-${focusSection}`, open: focusSection, tier: quick?.tier ?? 'core', n: (prev?.n ?? 0) + 1 }));
  }, [focusSection, setFocusSection]);
  const measureCadence = useLogStore((s) => s.measureCadence[profile.id] ?? 'monthly');
  const due = measureDue(entries, measureCadence, now);
  const periodicLabel = due.state === 'overdue' || due.state === 'never' ? 'Periodic •' : 'Periodic';
  const drawer = (id: (typeof CADENCE_SECTIONS)[Cadence][number]) => {
    const section = sectionByID(id);
    if (!section) return null;
    const focused = mode?.open === id;
    return (
      <View
        key={`${profile.id}-${id}-${focused ? mode?.n : 0}`}
        onLayout={(e) => {
          if (!focused || !scrollToFocus.current) return;
          scrollToFocus.current = false;
          scrollRef.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 72), animated: true });
        }}>
      <SectionDrawer
        section={section}
        draft={draft}
        entries={entries}
        profileID={profile.id}
        units={profile.units}
        now={now}
        onSave={() => saveSection(id)}
        canSave={sectionHasData(id)}
        defaultOpen={focused}
        defaultTier={focused ? mode?.tier : 'core'}
      />
      </View>
    );
  };
  return (
    <KeyboardAwareScrollView
      ref={scrollRef}
      bottomOffset={96}
      className="flex-1 bg-background"
      contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5"
      keyboardShouldPersistTaps="handled">
      <TopBar />
      <View className="gap-2">
        <Text className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Quick log</Text>
        <View className="flex-row flex-wrap gap-2">
          {modes.map((m) => {
            const on = mode?.id === m.id;
            return (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  setCadence(m.cadence);
                  setMode({ id: m.id, open: m.open, tier: m.tier, n: (mode?.n ?? 0) + 1 });
                }}
                className={cn('flex-row items-center gap-2 rounded-xl border px-3 py-3', on ? 'border-accent bg-inset' : 'border-border bg-field')}>
                <Icon name={m.icon as IconName} size={18} color={on ? Palette.sky : Palette.violet} />
                <Text className="text-sm font-medium text-foreground">{m.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {tabs.length > 1 ? (
        <PillToggle
          values={tabs.map((t) => t.id)}
          labels={tabs.map((t) => (t.id === 'daily' ? 'Daily' : t.id === 'periodic' ? periodicLabel : 'Exams & Labs'))}
          value={cadence}
          onChange={(v) => {
            setCadence(v);
            setMode(null);
          }}
          size="md"
          fill
        />
      ) : null}
      {cadence === 'daily' ? (
        <>
          {showSession ? <SessionContextCard draft={draft} entries={entries} profileID={profile.id} now={now} lastMealAt={lastMeal} /> : null}
          <DoseCard profileID={profile.id} day={draftDay(draft.measuredAt, now)} today={today} />
          {allowed('wearable') ? <OuraCard profileID={profile.id} /> : null}
          {daily.map(drawer)}
          {showJournal ? <JournalCard profileID={profile.id} /> : null}
        </>
      ) : null}
      {cadence === 'periodic' ? (
        <>
          {allowed('body') ? <MeasureCadenceCard entries={entries} profileID={profile.id} now={now} /> : null}
          {allowed('body') ? drawer('body') : null}
          {allowed('apnea') ? <PapSummaryCard entries={entries} now={now} /> : null}
          {allowed('apnea') ? drawer('apnea') : null}
        </>
      ) : null}
      {cadence === 'exams' ? (
        <>
          {allowed('vision') ? <RxSummaryCard entries={entries} now={now} /> : null}
          {allowed('vision') ? drawer('vision') : null}
          {!sel.active || labKeys ? <LabPanelsCard /> : null}
        </>
      ) : null}
      {tabs.length === 0 ? (
        <Card compact className="items-center gap-2 px-3 py-6">
          <Icon name="playlist-check" size={28} color={Palette.dim} />
          <Text className="text-base font-semibold text-foreground">Nothing selected to log</Text>
          <Text className="text-center text-sm text-muted">Pick the metrics you want to track. Anything you have logged before is kept.</Text>
          <Pressable accessibilityRole="button" onPress={openPicker} className="rounded-full bg-accent px-4 py-2.5">
            <Text className="text-sm font-semibold text-on-accent">Choose metrics</Text>
          </Pressable>
        </Card>
      ) : null}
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
      <Pressable
        accessibilityRole="button"
        onPress={() => setNodeOpen(true)}
        className="flex-row items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border py-3">
        <Icon name="plus" size={16} color={Palette.sky} />
        <Text className="text-sm font-medium text-accent">Add Node</Text>
      </Pressable>
      <AddNodeSheet open={nodeOpen} onClose={() => setNodeOpen(false)} profileID={profile.id} />
      <View className="flex-row items-center gap-1.5 px-1">
        <Icon name="information-outline" size={13} color={Palette.dim} />
        <Text className="flex-1 text-xs text-muted">Not a diagnostic tool. Track your data, not your diagnosis.</Text>
      </View>
      <SaveEntryButton onSave={save} disabled={!hasData} />
    </KeyboardAwareScrollView>
  );
}
