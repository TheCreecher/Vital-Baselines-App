import { useEffect, useState } from 'react';
import { BackHandler, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { ScreenHeader } from '@/components/screen-header';
import { Palette } from '@/constants/theme';
import { ChartNotesCard } from '@/features/trends/components/chart-notes-card';
import { ChangeBars } from '@/features/trends/components/change-bars';
import { DeltaCard } from '@/features/trends/components/delta-card';
import { MetricPickerSheet } from '@/features/trends/components/metric-picker-sheet';
import { MintButton } from '@/components/mint-button';
import { useUIStore } from '@/features/settings/store/settings-store';
import { TrendChart } from '@/features/trends/components/trend-chart';
import { useTrendsScreen } from '@/features/trends/hooks/use-trends-screen';
import { RangePicker } from '@/features/dashboard/components/range-picker';
import { cn } from '@/lib/cn';
import { fmtDate } from '@/lib/dates';
import { durations, easings } from '@/lib/motion';

const slideIn = SlideInDown.duration(durations.gentle).easing(easings.enter);
const slideOut = SlideOutDown.duration(durations.base).easing(easings.exit);

/**
 * Full-screen charts, opened from "View charts" on the Dashboard. iOS presents a full-screen Modal;
 * Android draws it in the main window (like Settings) so the status bar keeps the current theme.
 */
export function ChartsScreen() {
  const open = useUIStore((u) => u.chartsOpen);
  const close = useUIStore((u) => u.closeCharts);
  useEffect(() => {
    if (!open || Platform.OS === 'ios') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    const { remove: detach } = sub;
    return () => detach.call(sub);
  }, [open, close]);
  if (Platform.OS === 'ios')
    return (
      <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
        {open ? <ChartsBody onClose={close} /> : null}
      </Modal>
    );
  return open ? (
    <Animated.View entering={slideIn} exiting={slideOut} style={StyleSheet.absoluteFill}>
      <ChartsBody onClose={close} />
    </Animated.View>
  ) : null;
}

function ChartsBody({ onClose }: { onClose: () => void }) {
  const s = useTrendsScreen();
  const [picker, setPicker] = useState(false);
  const a = s.seriesA;
  const b = s.seriesB;
  const chooseMetrics = () => {
    // The tracked-metrics picker lives under this screen, so close Charts before opening it.
    onClose();
    useUIStore.getState().openMetricPicker();
  };
  return (
    <View className="flex-1 bg-background">
    <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" className="flex-1 bg-background" contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-4 gap-2.5">
      <View className="flex-row items-center gap-3 px-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Close charts" onPress={onClose} className="size-11 items-center justify-center rounded-full border border-border bg-surface">
          <Icon name="close" size={20} color={Palette.text} />
        </Pressable>
        <Text accessibilityRole="header" className="flex-1 text-2xl font-bold text-foreground">
          Charts
        </Text>
      </View>
      <ScreenHeader icon="chart-bar" iconColor={Palette.lavender} title="Your trends" subtitle="See how your logged values change over time." art={require('../../../../assets/images/art/mascot-trends.png')} />

      <RangePicker value={s.range} onChange={s.setRange} custom={s.custom} onCustomChange={s.setCustom} caption={s.rangeLabel} />

      {s.nothingSelected ? (
        <Card compact>
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">No chartable metrics selected</Text>
            <Text className="text-xs text-muted">Pick the metrics you log and they appear here as charts. Nothing you logged before is removed.</Text>
            <MintButton label="Choose metrics" variant="ghost" icon="tune-variant" onPress={chooseMetrics} />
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
          <IconBadge icon="chart-timeline-variant" tint="violet" size="sm" />
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">Recorded change</Text>
            <Text className="text-sm text-lavender">{s.summary}</Text>
          </View>
          <Image source={require('../../../../assets/images/art/mascot-summary.png')} className="h-16 w-16" contentFit="contain" />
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
    </View>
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
