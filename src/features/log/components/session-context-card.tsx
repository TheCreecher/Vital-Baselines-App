import { useDayStore } from '@/features/day/store/day-store';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { averageOver, useLogStore } from '@/features/log/store/log-store';
import type { Draft, LogEntry } from '@/features/log/types/log';
import { useSelection } from '@/features/selection/store/selection-store';
import { fmtDate, fmtDuration, fmtTime } from '@/lib/dates';
import { parseNumber, trimNumber } from '@/lib/units';

type Props = {
  draft: Draft;
  entries: LogEntry[];
  profileID: string;
  now: number;
  lastMealAt: string | undefined;
};

export function SessionContextCard({ draft, entries, profileID, now, lastMealAt }: Props) {
  const [open, setOpen] = useState(false);
  const measured = draft.measuredAt ? new Date(draft.measuredAt) : new Date(now);
  const avg7 = averageOver(entries, 7, (e) => e.sleepHours);
  const avg30 = averageOver(entries, 30, (e) => e.sleepHours);
  const fastStart = draft.lastMealAt ?? lastMealAt;
  const fasting = fastStart ? fmtDuration(measured.getTime() - new Date(fastStart).getTime()) : 'No meal yet';
  const sel = useSelection();
  const cells = [
    { key: 'session:measured', node: <Cell label="Measurement" value={fmtDate(measured)} sub={fmtTime(measured)} /> },
    { key: 'session:wake', node: <Cell label="Wake-up" value={draft.wakeAt ? fmtTime(draft.wakeAt) : '—'} /> },
    {
      key: 'session:sleep',
      node: (
        <Cell
          label="Last night's sleep"
          value={draft.sleepHours !== undefined ? `${trimNumber(draft.sleepHours, 1)} h` : '—'}
          sub={`7-day avg ${avg7 !== undefined ? `${trimNumber(avg7, 1)} h` : '—'}`}
          sub2={`30-day avg ${avg30 !== undefined ? `${trimNumber(avg30, 1)} h` : '—'}`}
        />
      ),
    },
    {
      key: 'session:fasting',
      node: (
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-1">
            <Icon name="timer-outline" size={12} color={Palette.mint} />
            <Text className="text-xs text-mint">Fasting</Text>
          </View>
          <Text className="text-base font-semibold text-mint">{fasting}</Text>
          <Text className="text-xs text-mint">since last meal</Text>
        </View>
      ),
    },
  ].filter((c) => sel.isOn(c.key));
  // A 2×2 grid keeps each value readable on narrow phones.
  const rows: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(cells.slice(i, i + 2));

  return (
    <Card compact className="px-3">
      <Pressable accessibilityRole="button" accessibilityLabel="Edit session context" onPress={() => setOpen(true)} className="gap-2">
        <View className="flex-row items-center gap-2">
          <Icon name="calendar-month-outline" size={18} />
          <Text className="flex-1 text-base font-medium text-foreground">Session context</Text>
          <Icon name="pencil-outline" size={14} color={Palette.muted} />
        </View>
        <View className="gap-3">
          {rows.map((row) => (
            <View key={row.map((c) => c.key).join('|')} className="flex-row items-stretch gap-3">
              {row[0].node}
              <Divider />
              {row[1] ? row[1].node : <View className="flex-1" />}
            </View>
          ))}
        </View>
      </Pressable>
      <SessionSheet open={open} onClose={() => setOpen(false)} draft={draft} profileID={profileID} measured={measured} fastStart={fastStart} />
    </Card>
  );
}

function Cell({ label, value, sub, sub2 }: { label: string; value: string; sub?: string; sub2?: string }) {
  return (
    <View className="flex-1 gap-1">
      <Text className="text-xs text-muted">
        {label}
      </Text>
      <Text className="text-base font-semibold text-foreground">
        {value}
      </Text>
      {sub ? (
        <Text className="text-xs text-muted">
          {sub}
        </Text>
      ) : null}
      {sub2 ? <Text className="text-xs text-muted">{sub2}</Text> : null}
    </View>
  );
}

function Divider() {
  return <View className="w-px bg-border" />;
}

type SheetProps = { open: boolean; onClose: () => void; draft: Draft; profileID: string; measured: Date; fastStart: string | undefined };

function SessionSheet({ open, onClose, draft, profileID, measured, fastStart }: SheetProps) {
  const setDraftMeta = useLogStore((s) => s.setDraftMeta);
  const set = (patch: Partial<Omit<Draft, 'values' | 'tags'>>) => setDraftMeta(profileID, patch);
  const [sleep, setSleep] = useState(draft.sleepHours !== undefined ? String(draft.sleepHours) : '');
  const [bed, setBed] = useState(draft.timeInBedHours !== undefined ? String(draft.timeInBedHours) : '');
  const wake = draft.wakeAt ? new Date(draft.wakeAt) : measured;
  const bedAt = draft.bedAt ? new Date(draft.bedAt) : new Date(wake.getTime() - 7 * 3_600_000);

  const setBedtime = (d: Date) => {
    const hours = (wake.getTime() - d.getTime()) / 3_600_000;
    set({ bedAt: d.toISOString(), timeInBedHours: hours > 0 ? Math.round(hours * 10) / 10 : undefined });
    if (hours > 0) setBed(trimNumber(hours, 1));
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Session context"
      subtitle="When this entry was measured, how you slept, and when you last ate."
      footer={<MintButton label="Done" onPress={onClose} />}>
      <View className="flex-row items-center justify-between gap-3">
        <DateField label="Measured at" mode="datetime" value={measured} maximumDate={new Date()} onChange={(d) => set({ measuredAt: d.toISOString() })} />
        {draft.measuredAt ? (
          <Pressable accessibilityRole="button" onPress={() => {
              set({ measuredAt: null });
              useDayStore.getState().setDay(null);
            }} className="rounded-full bg-inset px-3 py-1.5">
            <Text className="text-xs text-lavender">Use now</Text>
          </Pressable>
        ) : null}
      </View>
      <View className="flex-row gap-3">
        <DateField className="flex-1" label="Bedtime" mode="datetime" value={bedAt} onChange={setBedtime} />
        <DateField className="flex-1" label="Wake-up" mode="datetime" value={wake} onChange={(d) => set({ wakeAt: d.toISOString() })} />
      </View>
      <View className="flex-row gap-3">
        <FieldInput
          className="flex-1"
          label="Sleep"
          unit="h"
          numeric
          value={sleep}
          onChangeText={(t) => {
            setSleep(t);
            set({ sleepHours: parseNumber(t) });
          }}
        />
        <FieldInput
          className="flex-1"
          label="Time in bed"
          unit="h"
          numeric
          value={bed}
          onChangeText={(t) => {
            setBed(t);
            set({ timeInBedHours: parseNumber(t) });
          }}
        />
      </View>
      <View className="gap-2">
        <DateField
          label="Last meal (fasting starts here)"
          mode="datetime"
          maximumDate={new Date()}
          value={fastStart ? new Date(fastStart) : measured}
          onChange={(d) => set({ lastMealAt: d.toISOString() })}
        />
        <Text className="text-xs text-muted">Logging a meal on the Nutrition tab updates this automatically.</Text>
        {draft.lastMealAt ? (
          <Pressable accessibilityRole="button" onPress={() => set({ lastMealAt: undefined })} className="self-start rounded-full bg-inset px-3 py-1.5">
            <Text className="text-xs text-lavender">Use last logged meal</Text>
          </Pressable>
        ) : null}
      </View>
    </Sheet>
  );
}
