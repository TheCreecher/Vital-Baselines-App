import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { LabStatusCard } from '@/features/dashboard/components/lab-status-card';
import { QuickLogTiles } from '@/features/dashboard/components/quick-log-tiles';
import { RangePicker } from '@/features/dashboard/components/range-picker';
import { SummaryCard } from '@/features/dashboard/components/summary-card';
import { useDashboardScreen } from '@/features/dashboard/hooks/use-dashboard-screen';
import { DoseCard } from '@/features/doses/components/dose-card';
import { tallyLine } from '@/features/doses/utils/cycle';

export default function DashboardScreen() {
  const d = useDashboardScreen();
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5" keyboardShouldPersistTaps="handled">
      <TopBar />
      <RangePicker value={d.range} onChange={d.setRange} custom={d.custom} onCustomChange={d.setCustom} caption={d.resolved.label} />
      <MintButton icon="chart-line" variant="indigo" label="View charts" sublabel="Plot any tracked metric over time" onPress={d.openCharts} />
      <DoseCard profileID={d.profile.id} day={d.today} today={d.today} />
      {d.doses ? (
        <Card compact className="gap-1 px-3">
          <Text className="text-xs font-semibold uppercase tracking-wide text-muted">Dose marks · {d.resolved.label}</Text>
          <Text className="text-sm text-foreground">{tallyLine(d.doses.tally)}</Text>
          <Text className="text-xs text-lavender">
            Across {d.doses.meds} scheduled {d.doses.meds === 1 ? 'item' : 'items'}, counted from each start date up to today.
          </Text>
        </Card>
      ) : null}
      {d.groups.map((g) => (
        <SummaryCard key={g.group} group={g.group} items={g.items} />
      ))}
      {d.groups.length === 0 ? (
        <Card compact className="items-center gap-2 px-3 py-6">
          <Icon name="chart-box-outline" size={28} color={Palette.dim} />
          <Text className="text-base font-semibold text-foreground">{d.anyData ? 'Nothing logged in the last 7 days' : 'No entries yet'}</Text>
          <Text className="text-center text-sm text-muted">
            {d.anyData ? 'Metrics show here once they have an entry this week. Tap Show all to see every tracked metric.' : 'Your summaries appear here as you log. Start with a quick log below.'}
          </Text>
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/log')} className="rounded-full bg-accent px-4 py-2.5">
            <Text className="text-sm font-semibold text-on-accent">Open Log</Text>
          </Pressable>
        </Card>
      ) : null}
      {d.hidden > 0 || d.showAll ? (
        <Pressable accessibilityRole="button" accessibilityState={{ selected: d.showAll }} onPress={d.toggleShowAll} className="flex-row items-center justify-center gap-1.5 py-2">
          <Icon name={d.showAll ? 'eye-off-outline' : 'eye-outline'} size={16} color={Palette.lavender} />
          <Text className="text-sm font-semibold text-lavender">
            {d.showAll ? 'Show only metrics logged in the last 7 days' : `Show all · ${d.hidden} more tracked ${d.hidden === 1 ? 'metric' : 'metrics'}`}
          </Text>
        </Pressable>
      ) : null}
      <LabStatusCard labs={d.labs} rangeLabel={d.resolved.label} hasAnyLabs={d.hasAnyLabs} />
      <QuickLogTiles />
      <View className="px-2">
        <Text className="text-xs text-muted">Summaries are arithmetic on what you entered, not a diagnosis or medical advice. Ranges are the ones on your reports or in your settings.</Text>
      </View>
    </ScrollView>
  );
}
