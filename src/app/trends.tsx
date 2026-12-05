import { useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { ScreenHeader } from '@/components/screen-header';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { ChartNotesCard } from '@/features/trends/components/chart-notes-card';
import { ChangeBars } from '@/features/trends/components/change-bars';
import { DeltaCard } from '@/features/trends/components/delta-card';
import { MetricPickerSheet } from '@/features/trends/components/metric-picker-sheet';
import { MintButton } from '@/components/mint-button';
import { useUIStore } from '@/features/settings/store/settings-store';
import { TrendChart } from '@/features/trends/components/trend-chart';
import { useTrendsScreen } from '@/features/trends/hooks/use-trends-screen';
import { RANGES } from '@/features/trends/utils/metrics';
import { cn } from '@/lib/cn';
import { fmtDate } from '@/lib/dates';

export default function TrendsScreen() {
  const s = useTrendsScreen();
  const [picker, setPicker] = useState(false);
  const a = s.seriesA;
  const b = s.seriesB;
  return (
    <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" className="flex-1 bg-background" contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5">
      <TopBar />
      <ScreenHeader icon="chart-bar" iconColor={Palette.lavender} title="Trends" subtitle="See how your health changes over time." art={require('../../assets/images/art/mascot-trends.png')} />

      <View className="flex-row gap-1.5">
        {RANGES.map((r) => (
          <Pressable
            key={r}
            accessibilityRole="button"
            accessibilityState={{ selected: s.range === r }}
            onPress={() => s.setRange(r)}
            className={cn('flex-1 items-center rounded-full py-2', s.range === r ? 'bg-indigo' : 'bg-surface')}>
            <Text className={cn('text-sm font-semibold', s.range === r ? 'text-white' : 'text-lavender')}>{r}</Text>
          </Pressable>
        ))}
      </View>

      {s.nothingSelected ? (
        <Card compact>
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">No chartable metrics selected</Text>
            <Text className="text-xs text-muted">Pick the metrics you log and they appear here as charts. Nothing you logged before is removed.</Text>
            <MintButton label="Choose metrics" variant="ghost" icon="tune-variant" onPress={() => useUIStore.getState().openMetricPicker()} />
          </View>
        </Card>
      ) : null}

      <Card compact>
        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <IconBadge icon={a.metric.icon} tint="violet" size="sm" />
            <Pressable accessibilityRole="button" onPress={() => setPicker(true)} className="flex-1 flex-row items-center gap-1">
              <Text className="text-sm font-semibold text-foreground">
                {a.metric.label}
                {b ? ` vs ${b.metric.label}` : ''}
              </Text>
              <Chevron direction="down" size={14} />
            </Pressable>
          </View>
          <View className="flex-row gap-3">
            <Legend color="bg-violet" label={`${a.metric.label} (${a.unit})`} />
            {b ? <Legend color="bg-mint" label={`${b.metric.label} (${b.unit})`} /> : null}
          </View>
          <TrendChart a={s.visibleA} b={b ? s.visibleB : undefined} start={s.chartStart} end={s.now} markers={s.markers} animateKey={s.animateKey} />
        </View>
      </Card>

      <View className="flex-row gap-2.5">
        <DeltaCard series={a} d={s.dA} tint="violet" />
        {b && s.dB ? <DeltaCard series={b} d={s.dB} tint="mint" /> : null}
      </View>

      <Card compact>
        <View className="flex-row items-center gap-3">
          <IconBadge icon="lightbulb-on-outline" tint="violet" size="sm" />
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">Insight</Text>
            <Text className="text-sm text-lavender">{s.insight}</Text>
          </View>
          <Image source={require('../../assets/images/art/mascot-insight.png')} className="h-16 w-16" contentFit="contain" />
        </View>
      </Card>

      <Card compact>
        <View className="gap-2">
          <Text className="text-sm font-semibold text-foreground">Change per entry · {a.metric.label}</Text>
          {s.changes.length > 0 ? (
            <ChangeBars changes={s.changes} unit={a.unit} digits={a.digits} animateKey={s.animateKey} />
          ) : (
            <Text className="text-xs text-muted">Two or more entries in this range show the change between them.</Text>
          )}
        </View>
      </Card>

      <Card compact>
        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <Icon name="pill" size={20} color={Palette.lavender} />
            <Text className="text-sm font-semibold text-foreground">Medication events</Text>
          </View>
          {s.medEvents.length === 0 ? <Text className="text-xs text-muted">No medications or supplements started yet.</Text> : null}
          {s.medEvents.map((m) => (
            <View key={m.id} className="flex-row items-center gap-2 border-t border-border py-2">
              <View className={cn('h-2 w-2 rounded-full', m.tone === 'violet' ? 'bg-violet' : 'bg-mint')} />
              <Text className="w-24 text-xs text-muted">{fmtDate(m.t)}</Text>
              <Text className="flex-1 text-sm text-foreground">
                {m.label}
              </Text>
              <Text className="text-sm text-lavender">{m.detail}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card compact>
        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <Icon name="calendar-star" size={20} color={Palette.lavender} />
            <Text className="flex-1 text-sm font-semibold text-foreground">Exams & lab draws</Text>
            <Text className="text-xs text-muted">Shown on the chart</Text>
          </View>
          {s.examEvents.length === 0 ? <Text className="text-xs text-muted">No eye exams or lab results logged yet.</Text> : null}
          {s.examEvents.map((m) => (
            <View key={m.id} className="flex-row items-center gap-2 border-t border-border py-2">
              <Icon name={m.kind === 'lab' ? 'flask-outline' : 'glasses'} size={14} color={m.kind === 'lab' ? Palette.rose : Palette.amber} />
              <Text className="w-24 text-xs text-muted">{fmtDate(m.t)}</Text>
              <Text className="text-sm text-foreground">{m.label}</Text>
              <Text className="flex-1 text-right text-xs text-lavender">
                {m.detail}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <ChartNotesCard notes={s.notes} onAdd={s.addNote} onRemove={s.removeNote} />

      <Pressable accessibilityRole="button" onPress={() => setPicker(true)}>
        <Card compact>
          <View className="flex-row items-center gap-3">
            <IconBadge icon="chart-bar" tint="indigo" size="sm" />
            <View className="flex-1">
              <Text className="text-sm font-semibold text-foreground">Compare metrics</Text>
              <Text className="text-xs text-lavender">See how different metrics relate to each other.</Text>
            </View>
            <Chevron direction="right" size={16} />
          </View>
        </Card>
      </Pressable>

      <MetricPickerSheet open={picker} onClose={() => setPicker(false)} metrics={s.metrics} metricA={s.metricA} metricB={s.metricB} onChangeA={s.setMetricA} onChangeB={s.setMetricB} />
    </KeyboardAwareScrollView>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <View className={cn('h-2 w-2 rounded-full', color)} />
      <Text className="text-xs text-lavender">{label}</Text>
    </View>
  );
}
