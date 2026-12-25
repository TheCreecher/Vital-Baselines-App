import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { CommonPanelsList } from '@/features/labs/components/common-panels-list';
import { DeltaPill } from '@/features/labs/components/delta-pill';
import { PinMarkerList } from '@/features/labs/components/pin-marker-list';
import { RangeBar } from '@/features/labs/components/range-bar';
import { markersFor, panelResults, useLabsStore } from '@/features/labs/store/labs-store';
import type { LabResult, MarkerDef, PanelID, Range } from '@/features/labs/types/labs';
import { commonPanelByID } from '@/features/labs/utils/common-panels';
import { GROUP_ORDER, MARKERS, panelByID } from '@/features/labs/utils/lab-catalog';
import { derivedLines } from '@/features/labs/utils/lab-derived';
import { fmtRange, fmtValue, markerSpec, readMarker } from '@/features/labs/utils/lab-display';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { fmtDate } from '@/lib/dates';
import { cn } from '@/lib/cn';
import { parseNumber, trimNumber } from '@/lib/units';

type PanelSheetProps = { panelID: PanelID | null; onClose: () => void; onAddResult: (id: PanelID) => void; onEditResult: (id: PanelID, resultID: string) => void };

/** Every marker in a panel: latest value, change vs the prior test and vs range, editable ranges and the test history. */
export function PanelSheet({ panelID, onClose, onAddResult, onEditResult }: PanelSheetProps) {
  const profile = useActiveProfile();
  const units = useUnits();
  const results = useLabsStore((s) => s.results);
  const overrides = useLabsStore((s) => s.ranges[profile.id]);
  const custom = useLabsStore((s) => s.customMarkers);
  const deleteResult = useLabsStore((s) => s.deleteResult);
  const removeCustomMarker = useLabsStore((s) => s.removeCustomMarker);
  const [editing, setEditing] = useState<string | null>(null);
  const [showCommon, setShowCommon] = useState(false);
  const [pinning, setPinning] = useState(false);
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
        setShowCommon(false);
        setPinning(false);
        onClose();
      }}
      title={panel.title}
      subtitle={latest ? `Latest test ${fmtDate(latest.date)}${list[1] ? ` · compared with ${fmtDate(list[1].date)}` : ''}` : 'No results yet'}
      footer={<MintButton label="Add results" icon="plus" onPress={() => onAddResult(id)} disabled={markers.length === 0} />}>
      <View className="gap-3">
        {groupsFor(markers).map((g) => (
          <View key={g.title || 'all'} className="gap-3">
            {g.title ? <Text className="text-xs uppercase text-muted">{g.title}</Text> : null}
            {g.markers.map((mk) => (
              <MarkerCard
                key={mk.key}
                marker={mk}
                latest={latest}
                prior={list[1]}
                overrides={overrides}
                editing={editing === mk.key}
                onToggleEdit={() => setEditing(editing === mk.key ? null : mk.key)}
                onDoneEdit={() => setEditing(null)}
                onRemove={id === 'custom' ? () => confirmDelete({ title: `Remove ${mk.label}?`, message: 'Its past values stay in your results.', confirmLabel: 'Remove', onConfirm: () => removeCustomMarker(mk.key) }) : undefined}
              />
            ))}
          </View>
        ))}
        <DerivedList result={latest} />
        {id === 'custom' ? <CustomMarkerForm /> : null}
        <Pressable accessibilityRole="button" onPress={() => setShowCommon(!showCommon)}>
          <Text className="text-xs text-lavender">{showCommon ? 'Hide common panels' : 'Common panels: what a CMP, BMP or CBC includes'}</Text>
        </Pressable>
        {showCommon ? <CommonPanelsList /> : null}
        {markers.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: pinning }} onPress={() => setPinning(!pinning)} className="flex-row items-center gap-2">
            <Icon name="pin-outline" size={16} color={Palette.lavender} />
            <Text className="text-xs text-lavender">{pinning ? 'Hide marker pin' : 'Pin a marker to the Lab panels row'}</Text>
          </Pressable>
        ) : null}
        {pinning ? <PinMarkerList panelID={id} onDone={() => setPinning(false)} /> : null}
        {list.length > 0 ? (
          <View className="gap-1.5">
            <Text className="text-xs uppercase text-muted">Test history</Text>
            {list.map((res) => (
              <View key={res.id} className="flex-row items-center gap-3 rounded-xl bg-inset px-3 py-2">
                <View className="flex-1">
                  <Text className="text-sm text-foreground">{fmtDate(res.date)}</Text>
                  <Text className="text-xs text-muted" numberOfLines={2}>
                    {Object.keys(res.values).length + Object.keys(res.textValues ?? {}).length} results
                    {res.labName ? ` · ${res.labName}` : ''}
                    {res.orderingClinician ? ` · ${res.orderingClinician}` : ''}
                    {res.collectedAt ? ` · Collected ${res.collectedAt}` : ''}
                  </Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Edit test from ${fmtDate(res.date)}`} onPress={() => onEditResult(id, res.id)} className="px-1 py-1">
                  <Text className="text-xs font-semibold text-lavender">Edit</Text>
                </Pressable>
                <Pressable
                  className="px-1 py-1"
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

interface MarkerGroupView {
  title: string;
  markers: MarkerDef[];
}

function groupsFor(markers: MarkerDef[]): MarkerGroupView[] {
  if (!markers.some((mk) => mk.group)) return [{ title: '', markers }];
  const out: MarkerGroupView[] = GROUP_ORDER.map((g) => ({ title: g, markers: markers.filter((mk) => mk.group === g) }));
  const rest = markers.filter((mk) => !mk.group);
  if (rest.length > 0) out.push({ title: 'Other', markers: rest });
  return out.filter((g) => g.markers.length > 0);
}

type MarkerCardProps = {
  marker: MarkerDef;
  latest?: LabResult;
  prior?: LabResult;
  overrides?: Record<string, Range>;
  editing: boolean;
  onToggleEdit: () => void;
  onDoneEdit: () => void;
  onRemove?: () => void;
};

function MarkerCard({ marker: mk, latest, prior, overrides, editing, onToggleEdit, onDoneEdit, onRemove }: MarkerCardProps) {
  const units = useUnits();
  const r = readMarker(mk, latest, prior, overrides, units);
  const included = (mk.panels ?? []).map((p) => commonPanelByID(p)?.short).filter((x) => x !== undefined);
  const hasResult = r.value !== undefined || r.textValue !== undefined;
  return (
    <View className="gap-1.5 rounded-2xl bg-inset p-3">
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <Text className="text-sm font-semibold text-foreground">{mk.label}</Text>
          <Text className="text-xs text-muted">{r.value !== undefined ? `App comparison: ${r.vsRange}` : r.textValue !== undefined ? 'Result as printed' : 'Not in latest test'}</Text>
        </View>
        <Text className="text-lg font-bold text-foreground">{r.value !== undefined ? fmtValue(r.value, r.spec) : r.textValue ?? '—'}</Text>
        <Text className="text-xs text-muted">{r.value !== undefined ? r.spec.label : ''}</Text>
      </View>
      {r.printedFlag !== undefined ? <Text className="text-xs text-muted">Report flag / marker: {r.printedFlag}</Text> : null}
      {r.value !== undefined ? <RangeBar value={r.value} range={r.range} status={r.status} /> : null}
      <View className="flex-row items-center gap-2">
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${mk.label} range`} onPress={onToggleEdit} className="flex-1">
          <Text className="text-xs text-lavender">
            Printed reference range {fmtRange(r.range, r.spec)}
            {r.fromReport ? ' (from this report)' : ''} · Edit
          </Text>
        </Pressable>
        {r.status ? <Text className={cn('text-xs font-semibold', r.status === 'Within Range' ? 'text-mint' : 'text-rose')}>App comparison: {r.status}</Text> : null}
        {r.value !== undefined ? <DeltaPill pct={r.pct} tone={r.tone} /> : null}
      </View>
      {r.prior !== undefined && r.value !== undefined ? (
        <Text className="text-xs text-muted">
          {fmtValue(r.prior, r.spec)} → {fmtValue(r.value, r.spec)} {r.spec.label} since prior test
        </Text>
      ) : null}
      {included.length > 0 ? (
        <View className="flex-row flex-wrap items-center gap-1">
          <Text className="text-xs text-muted">Included in:</Text>
          {included.map((name) => (
            <View key={name} className="rounded-full border border-border px-2 py-0.5">
              <Text className="text-xs text-muted">{name}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {editing ? <RangeEditor marker={mk} onDone={onDoneEdit} /> : null}
      {onRemove ? (
        <Pressable accessibilityRole="button" onPress={onRemove}>
          <Text className="text-xs text-rose">Remove biomarker</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Arithmetic from the latest report's own entries. Shown, never saved. */
function DerivedList({ result }: { result?: LabResult }) {
  const units = useUnits();
  const lines = derivedLines(result);
  if (lines.length === 0) return null;
  return (
    <View className="gap-1 rounded-2xl border border-border p-3">
      <Text className="text-xs uppercase text-muted">Calculated from your entries</Text>
      {lines.map((d) => {
        const mk = MARKERS.find((x) => x.key === d.key);
        const spec = mk ? markerSpec(mk, units) : undefined;
        const shown = spec ? `${fmtValue(d.value, spec)} ${spec.label}` : `${trimNumber(d.value, d.digits)} ${d.unit}`;
        return (
          <Text key={d.key} className="text-xs text-foreground">
            {d.label}: {shown.trim()} <Text className="text-muted">({d.formula}, not saved)</Text>
          </Text>
        );
      })}
    </View>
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
