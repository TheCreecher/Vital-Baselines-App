import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { Pressable } from '@/components/pressable';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { DeltaPill } from '@/features/labs/components/delta-pill';
import { RangeBar } from '@/features/labs/components/range-bar';
import { markersFor, panelResults, useLabsStore } from '@/features/labs/store/labs-store';
import type { MarkerDef, PanelID } from '@/features/labs/types/labs';
import { panelByID } from '@/features/labs/utils/lab-catalog';
import { fmtRange, fmtValue, markerSpec, readMarker } from '@/features/labs/utils/lab-display';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { fmtDate } from '@/lib/dates';
import { cn } from '@/lib/cn';
import { parseNumber, trimNumber } from '@/lib/units';

type PanelSheetProps = { panelID: PanelID | null; onClose: () => void; onAddResult: (id: PanelID) => void };

/** Every marker in a panel: latest value, change vs the prior test and vs range, editable ranges and the test history. */
export function PanelSheet({ panelID, onClose, onAddResult }: PanelSheetProps) {
  const profile = useActiveProfile();
  const units = useUnits();
  const results = useLabsStore((s) => s.results);
  const overrides = useLabsStore((s) => s.ranges[profile.id]);
  const custom = useLabsStore((s) => s.customMarkers);
  const deleteResult = useLabsStore((s) => s.deleteResult);
  const removeCustomMarker = useLabsStore((s) => s.removeCustomMarker);
  const [editing, setEditing] = useState<string | null>(null);
  const id = panelID ?? 'cmp';
  const panel = panelByID(id);
  const list = panelResults(results, profile.id, id);
  const markers = markersFor(id, custom, profile.id);
  const latest = list[0];

  return (
    <Sheet
      open={panelID !== null}
      onClose={() => {
        setEditing(null);
        onClose();
      }}
      title={panel.title}
      subtitle={latest ? `Latest test ${fmtDate(latest.date)}${list[1] ? ` · compared with ${fmtDate(list[1].date)}` : ''}` : 'No results yet'}
      footer={<MintButton label="Add results" icon="plus" onPress={() => onAddResult(id)} disabled={markers.length === 0} />}>
      <View className="gap-3">
        {markers.map((mk) => {
          const r = readMarker(mk, latest, list[1], overrides, units);
          return (
            <View key={mk.key} className="gap-1.5 rounded-2xl bg-inset p-3">
              <View className="flex-row items-center gap-2">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground">{mk.label}</Text>
                  <Text className="text-xs text-muted">{r.value !== undefined ? r.vsRange : 'Not in latest test'}</Text>
                </View>
                <Text className="text-lg font-bold text-foreground">{fmtValue(r.value, r.spec)}</Text>
                <Text className="text-xs text-muted">{r.spec.label}</Text>
              </View>
              {r.value !== undefined ? <RangeBar value={r.value} range={r.range} status={r.status} /> : null}
              <View className="flex-row items-center gap-2">
                <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${mk.label} range`} onPress={() => setEditing(editing === mk.key ? null : mk.key)} className="flex-1">
                  <Text className="text-xs text-lavender">Range {fmtRange(r.range, r.spec)} · Edit</Text>
                </Pressable>
                {r.status ? <Text className={cn('text-xs font-semibold', r.status === 'Within Range' ? 'text-mint' : 'text-rose')}>{r.status}</Text> : null}
                {r.value !== undefined ? <DeltaPill pct={r.pct} tone={r.tone} /> : null}
              </View>
              {r.prior !== undefined && r.value !== undefined ? (
                <Text className="text-xs text-muted">
                  {fmtValue(r.prior, r.spec)} → {fmtValue(r.value, r.spec)} {r.spec.label} since prior test
                </Text>
              ) : null}
              {editing === mk.key ? <RangeEditor marker={mk} onDone={() => setEditing(null)} /> : null}
              {id === 'custom' ? (
                <Pressable accessibilityRole="button" onPress={() => confirmDelete({ title: `Remove ${mk.label}?`, message: 'Its past values stay in your results.', confirmLabel: 'Remove', onConfirm: () => removeCustomMarker(mk.key) })}>
                  <Text className="text-xs text-rose">Remove biomarker</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {id === 'custom' ? <CustomMarkerForm /> : null}
        {list.length > 0 ? (
          <View className="gap-1.5">
            <Text className="text-xs uppercase text-muted">Test history</Text>
            {list.map((res) => (
              <View key={res.id} className="flex-row items-center justify-between rounded-xl bg-inset px-3 py-2">
                <Text className="text-sm text-foreground">{fmtDate(res.date)}</Text>
                <Text className="text-xs text-muted">{Object.keys(res.values).length} values</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete test from ${fmtDate(res.date)}`}
                  onPress={() => confirmDelete({ title: 'Delete this test?', message: `All ${panel.short} values from ${fmtDate(res.date)} will be removed.`, onConfirm: () => deleteResult(res.id) })}>
                  <Text className="text-xs text-rose">Delete</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}

function RangeEditor({ marker, onDone }: { marker: MarkerDef; onDone: () => void }) {
  const profile = useActiveProfile();
  const units = useUnits();
  const overrides = useLabsStore((s) => s.ranges[profile.id]);
  const setRange = useLabsStore((s) => s.setRange);
  const spec = markerSpec(marker, units);
  const cur = overrides?.[marker.key] ?? { low: marker.low, high: marker.high };
  const show = (v?: number) => (v === undefined ? '' : trimNumber(spec.toDisplay(v), spec.digits + 1));
  const [low, setLow] = useState(show(cur.low));
  const [high, setHigh] = useState(show(cur.high));
  const save = () => {
    const l = parseNumber(low);
    const h = parseNumber(high);
    setRange(profile.id, marker.key, { low: l === undefined ? undefined : spec.fromDisplay(l), high: h === undefined ? undefined : spec.fromDisplay(h) });
    onDone();
  };
  const reset = () => {
    setRange(profile.id, marker.key, { low: marker.low, high: marker.high });
    onDone();
  };
  return (
    <View className="gap-2">
      <View className="flex-row gap-2">
        <FieldInput className="flex-1" label="Low" value={low} onChangeText={setLow} numeric unit={spec.label} />
        <FieldInput className="flex-1" label="High" value={high} onChangeText={setHigh} numeric unit={spec.label} />
      </View>
      <View className="flex-row gap-2">
        <MintButton className="flex-1" label="Save range" onPress={save} />
        <MintButton className="flex-1" label="Lab default" variant="ghost" onPress={reset} />
      </View>
    </View>
  );
}

function CustomMarkerForm() {
  const profile = useActiveProfile();
  const add = useLabsStore((s) => s.addCustomMarker);
  const [label, setLabel] = useState('');
  const [unit, setUnit] = useState('');
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  const submit = () => {
    add({ profileID: profile.id, label: label.trim(), unit: unit.trim(), low: parseNumber(low), high: parseNumber(high) });
    setLabel('');
    setUnit('');
    setLow('');
    setHigh('');
  };
  return (
    <View className="gap-2 rounded-2xl border border-border p-3">
      <Text className="text-sm font-semibold text-foreground">Add a biomarker</Text>
      <View className="flex-row gap-2">
        <FieldInput className="flex-1" label="Name" value={label} onChangeText={setLabel} placeholder="Homocysteine" />
        <FieldInput className="w-24" label="Unit" value={unit} onChangeText={setUnit} placeholder="µmol/L" />
      </View>
      <View className="flex-row gap-2">
        <FieldInput className="flex-1" label="Low" value={low} onChangeText={setLow} numeric />
        <FieldInput className="flex-1" label="High" value={high} onChangeText={setHigh} numeric />
      </View>
      <MintButton label="Add biomarker" icon="plus" variant="indigo" onPress={submit} disabled={label.trim() === ''} />
    </View>
  );
}
