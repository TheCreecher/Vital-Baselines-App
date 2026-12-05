import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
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
import { useLogScreen } from '@/features/log/hooks/use-log-screen';
import { useLogStore } from '@/features/log/store/log-store';
import type { Cadence } from '@/features/log/types/log';
import { measureDue } from '@/features/log/utils/cadence';
import { CADENCE_SECTIONS, sectionByID } from '@/features/log/utils/catalog';
import { OuraCard } from '@/features/wearables/components/oura-card';
import { fadeIn } from '@/lib/motion';

const CADENCES = ['daily', 'periodic', 'exams'] as const;

export default function LogScreen() {
  const { profile, entries, draft, now, lastMeal, hasData, save, celebrate, dismissCelebrate } = useLogScreen();
  const [cadence, setCadence] = useState<Cadence>('daily');
  const measureCadence = useLogStore((s) => s.measureCadence[profile.id] ?? 'monthly');
  const due = measureDue(entries, measureCadence, now);
  const periodicLabel = due.state === 'overdue' || due.state === 'never' ? 'Periodic •' : 'Periodic';
  const drawer = (id: (typeof CADENCE_SECTIONS)[Cadence][number]) => {
    const section = sectionByID(id);
    if (!section) return null;
    return <SectionDrawer key={`${profile.id}-${id}`} section={section} draft={draft} entries={entries} profileID={profile.id} units={profile.units} />;
  };
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5"
      keyboardShouldPersistTaps="handled">
      <TopBar />
      <PillToggle values={CADENCES} labels={['Daily', periodicLabel, 'Exams & Labs']} value={cadence} onChange={setCadence} size="md" fill />
      {cadence === 'daily' ? (
        <>
          <SessionContextCard draft={draft} entries={entries} profileID={profile.id} now={now} lastMealAt={lastMeal} />
          <OuraCard profileID={profile.id} />
          {CADENCE_SECTIONS.daily.map(drawer)}
        </>
      ) : null}
      {cadence === 'periodic' ? (
        <>
          <MeasureCadenceCard entries={entries} profileID={profile.id} now={now} />
          {drawer('body')}
          <PapSummaryCard entries={entries} now={now} />
          {drawer('apnea')}
        </>
      ) : null}
      {cadence === 'exams' ? (
        <>
          <RxSummaryCard entries={entries} now={now} />
          {drawer('vision')}
          <LabPanelsCard />
        </>
      ) : null}
      {celebrate ? (
        <Animated.View entering={fadeIn}>
          <Card compact className="flex-row items-center gap-3 border-mint px-3">
            <Icon name="fire" size={24} color={Palette.mint} />
            <View className="flex-1">
              <Text className="text-sm font-semibold text-mint">{celebrate}-day logging streak</Text>
              <Text className="text-xs text-muted">A week of check-ins in a row. Trends get sharper with every one.</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={dismissCelebrate} className="p-1">
              <Icon name="close" size={16} color={Palette.muted} />
            </Pressable>
          </Card>
        </Animated.View>
      ) : null}
      <View className="flex-row items-center gap-1.5 px-1">
        <Icon name="information-outline" size={13} color={Palette.dim} />
        <Text className="flex-1 text-xs text-muted">Not a diagnostic tool. Track your data, not your diagnosis.</Text>
      </View>
      <SaveEntryButton onSave={save} disabled={!hasData} />
    </ScrollView>
  );
}
