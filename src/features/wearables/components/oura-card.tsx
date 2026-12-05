import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useOuraCard } from '@/features/wearables/hooks/use-oura-card';
import type { OuraDay } from '@/features/wearables/types/wearables';
import { confirmDelete } from '@/lib/confirm';
import { cn } from '@/lib/cn';
import { fmtHoursMinutes, fmtShort } from '@/lib/dates';
import { formatNumber, trimNumber } from '@/lib/units';

/** Oura Ring file import (no account link): last import, the latest night's sleep and stages, HRV, readiness and activity. */
export function OuraCard({ profileID }: { profileID: string }) {
  const o = useOuraCard(profileID);
  const status = o.info ? (o.info.sample ? 'Sample nights · import your export to replace' : `Imported ${fmtShort(o.info.at)} · ${o.days.length} days`) : 'No file imported yet · JSON or CSV from your Oura export';

  return (
    <Card compact className="gap-2.5 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="ring" tint="indigo" />
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-semibold text-foreground">Oura Ring · file import</Text>
          <View className="flex-row items-center gap-1.5">
            <View className={cn('size-1.5 rounded-full', o.info && !o.info.sample ? 'bg-mint' : 'bg-amber')} />
            <Text className="flex-1 text-xs text-muted">
              {status}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Import Oura files"
          isDisabled={o.busy}
          onPress={o.runImport}
          className="flex-row items-center gap-1 rounded-full bg-indigo px-3 py-1.5">
          <Icon name="file-import" size={14} color={Palette.white} />
          <Text className="text-xs font-medium text-white">{o.busy ? 'Reading…' : 'Import'}</Text>
        </Pressable>
      </View>

      {o.latest ? (
        <>
          <Night day={o.latest} />
          <View className="flex-row gap-2">
            <Stat label="HRV" value={o.latest.hrv !== undefined ? `${o.latest.hrv} ms` : '—'} sub={o.avgHRV !== undefined ? `7d avg ${trimNumber(o.avgHRV, 0)}` : undefined} />
            <Stat label="Readiness" value={o.latest.readiness !== undefined ? String(o.latest.readiness) : '—'} sub={o.avgReadiness !== undefined ? `7d avg ${trimNumber(o.avgReadiness, 0)}` : undefined} />
            <Stat label="Steps" value={o.latest.steps !== undefined ? formatNumber(o.latest.steps) : '—'} sub={o.latest.activeCalories !== undefined ? `${o.latest.activeCalories} active cal` : undefined} />
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable accessibilityRole="button" onPress={o.applyLatest} className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-border bg-inset py-1.5">
              <Icon name="arrow-down-bold-circle-outline" size={14} color={Palette.mint} />
              <Text className="text-xs font-medium text-mint">Use in today&apos;s entry</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove Oura data"
              onPress={() => confirmDelete({ title: 'Remove Oura data?', message: 'Imported nights are removed from this profile. Saved log entries stay.', confirmLabel: 'Remove', onConfirm: o.clear })}
              className="p-1.5">
              <Icon name="trash-can-outline" size={16} color={Palette.muted} />
            </Pressable>
          </View>
        </>
      ) : (
        <Text className="text-xs text-muted">Export from the Oura app or web (Membership › Download data), unzip it, then pick the sleep, readiness and activity files. Nothing is uploaded.</Text>
      )}
    </Card>
  );
}

const STAGES: { key: 'deepHours' | 'remHours' | 'lightHours' | 'awakeHours'; label: string; cls: string }[] = [
  { key: 'deepHours', label: 'Deep', cls: 'bg-indigo' },
  { key: 'remHours', label: 'REM', cls: 'bg-violet' },
  { key: 'lightHours', label: 'Light', cls: 'bg-lavender' },
  { key: 'awakeHours', label: 'Awake', cls: 'bg-amber' },
];

function Night({ day }: { day: OuraDay }) {
  const total = STAGES.reduce((a, s) => a + (day[s.key] ?? 0), 0);
  return (
    <View className="gap-1.5 rounded-xl bg-inset px-3 py-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-xs text-muted">Night of {fmtShort(`${day.date}T12:00:00`)}</Text>
        <Text className="text-sm font-semibold text-foreground">
          {day.sleepHours !== undefined ? fmtHoursMinutes(day.sleepHours) : '—'}
          {day.sleepScore !== undefined ? <Text className="text-xs text-muted"> · score {day.sleepScore}</Text> : null}
        </Text>
      </View>
      {total > 0 ? (
        <>
          <View className="h-2 flex-row overflow-hidden rounded-full">
            {STAGES.map((s) => (
              <View key={s.key} className={s.cls} style={{ width: `${((day[s.key] ?? 0) / total) * 100}%` }} />
            ))}
          </View>
          <View className="flex-row justify-between">
            {STAGES.map((s) => (
              <Text key={s.key} className="text-xs text-muted">
                {s.label} {day[s.key] !== undefined ? `${trimNumber(day[s.key] ?? 0, 1)}h` : '—'}
              </Text>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View className="flex-1 gap-0.5 rounded-xl bg-inset px-2.5 py-1.5">
      <Text className="text-xs text-muted">{label}</Text>
      <Text className="text-base font-bold text-foreground">{value}</Text>
      {sub ? (
        <Text className="text-xs text-dim">
          {sub}
        </Text>
      ) : null}
    </View>
  );
}
