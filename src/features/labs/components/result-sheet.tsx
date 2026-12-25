import { Switch, Text, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Chip } from '@/components/chip';
import { DayBadge } from '@/features/day/components/day-badge';
import { dayKey } from '@/lib/dates';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { AddMarkerPicker } from '@/features/labs/components/add-marker-picker';
import { LabRecordBanner } from '@/features/labs/components/lab-record-banner';
import { aliasHint, useResultForm } from '@/features/labs/hooks/use-result-form';
import { effectiveRange } from '@/features/labs/store/labs-store';
import type { LabFlag, MarkerDef, PanelID } from '@/features/labs/types/labs';
import { GROUP_ORDER } from '@/features/labs/utils/lab-catalog';
import { fmtRange, markerSpec } from '@/features/labs/utils/lab-display';

interface ResultSheetProps {
  panelID: PanelID | null;
  /** A saved result to edit in place. Omit for a new test. */
  editID?: string | null;
  onClose: () => void;
}

/** Enter or edit one dated test for a panel. Values are typed in display units and stored canonically. */
export function ResultSheet({ panelID, editID, onClose }: ResultSheetProps) {
  if (!panelID) return null;
  return <ResultForm key={`${panelID}:${editID ?? 'new'}`} panelID={panelID} editID={editID} onClose={onClose} />;
}

type Form = ReturnType<typeof useResultForm>;

function grouped(markers: MarkerDef[]): { title?: string; list: MarkerDef[] }[] {
  const out: { title?: string; list: MarkerDef[] }[] = [{ list: markers.filter((mk) => !mk.group) }];
  for (const g of GROUP_ORDER) out.push({ title: g, list: markers.filter((mk) => mk.group === g) });
  return out.filter((g) => g.list.length > 0);
}

const FLAGS: LabFlag[] = ['H', 'L', 'A', '★'];

function MarkerField({ mk, f }: { mk: MarkerDef; f: Form }) {
  const spec = markerSpec(mk, f.units);
  const hasValue = (f.text[mk.key] ?? '').trim() !== '' || (f.qualitative[mk.key] ?? '').trim() !== '';
  const alias = aliasHint(mk);
  const range = `Printed reference range ${fmtRange(effectiveRange(mk, f.overrides), spec)}`;
  return (
    <View className="gap-2">
      <FieldInput label={mk.label} hint={alias ? `${range} · ${alias}` : range} value={f.text[mk.key] ?? ''} onChangeText={(t) => f.setValue(mk.key, t)} numeric unit={spec.label} />
      <FieldInput
        label="Result as printed (optional)"
        hint="A printed word result such as Nonreactive or Negative"
        value={f.qualitative[mk.key] ?? ''}
        onChangeText={(t) => f.setQualitativeValue(mk.key, t)}
        placeholder="e.g. Nonreactive"
      />
      {hasValue ? (
        <>
          <View className="gap-1.5">
            <Text className="text-xs text-muted">Report flag / marker (optional)</Text>
            <View className="flex-row flex-wrap gap-2">
              {FLAGS.map((flag) => (
                <Chip key={flag} label={flag} selected={f.flags[mk.key] === flag} onPress={() => f.setFlag(mk.key, flag)} />
              ))}
            </View>
          </View>
          <FieldInput
            label="Printed reference range (optional)"
            hint={`As shown on your report, in ${spec.label || 'the same units'}`}
            value={f.printed[mk.key] ?? ''}
            onChangeText={(t) => f.setPrintedValue(mk.key, t)}
            placeholder="e.g. < 200 or 3.5–5.1"
          />
        </>
      ) : null}
    </View>
  );
}

function MarkerGroups({ markers, f }: { markers: MarkerDef[]; f: Form }) {
  return (
    <View className="gap-3">
      {grouped(markers).map((g) => (
        <View key={g.title ?? 'main'} className="gap-3">
          {g.title ? <Text className="text-xs font-semibold uppercase text-muted">{g.title}</Text> : null}
          {g.list.map((mk) => (
            <MarkerField key={mk.key} mk={mk} f={f} />
          ))}
        </View>
      ))}
    </View>
  );
}

function ResultForm({ panelID, editID, onClose }: { panelID: PanelID; editID?: string | null; onClose: () => void }) {
  const f = useResultForm(panelID, editID, onClose);
  return (
    <Sheet
      open
      onClose={onClose}
      title={f.title}
      subtitle={f.original ? 'Untouched fields keep their saved value. Clear a field to remove it.' : "Leave a field blank if it wasn't tested."}
      footer={<MintButton label={f.original ? 'Save changes' : 'Save results'} icon="check" onPress={f.save} disabled={!f.canSave} />}>
      <View className="gap-4">
        <LabRecordBanner />
        <DateField label="Collected date & time" value={f.date} onChange={f.setDate} maximumDate={new Date()} />
        <DayBadge dayKey={dayKey(f.date)} today={dayKey(new Date())} />
        <FieldInput label="Collected date & time as printed (optional)" value={f.collectedAt} onChangeText={f.setCollectedAt} placeholder="e.g. 11/14/2026 7:42 AM" />
        <View className="flex-row gap-2">
          <FieldInput className="flex-1" label="Testing facility / laboratory (optional)" value={f.labName} onChangeText={f.setLabName} placeholder="CentraCare" />
          <FieldInput className="w-28" label="Fasting" value={f.fasting} onChangeText={f.setFasting} numeric unit="h" placeholder="12" />
        </View>
        <FieldInput label="Ordering clinician / provider (optional)" value={f.orderingClinician} onChangeText={f.setOrderingClinician} placeholder="e.g. A. Rivera, MD" />
        {f.siblings > 1 ? (
          <View className="flex-row items-center gap-3">
            <Text className="flex-1 text-sm text-foreground">Apply date, facility and collected time to all {f.siblings} panels from this report</Text>
            <Switch value={f.wholeReport} onValueChange={f.setWholeReport} trackColor={{ true: Palette.mint }} />
          </View>
        ) : null}
        {f.core.length === 0 && f.expanded.length === 0 ? <Text className="text-xs text-muted">No biomarkers in this panel yet. Create one below.</Text> : null}
        <MarkerGroups markers={f.core} f={f} />
        {f.expanded.length > 0 ? (
          <View className="gap-3">
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: f.showExpanded }} onPress={() => f.setShowExpanded(!f.showExpanded)} className="flex-row items-center gap-2 border-t border-border pt-3">
              <Text className="flex-1 text-sm font-semibold text-foreground">Expanded · {f.expanded.length} more</Text>
              <Text className="text-xs text-muted">Ratios, differentials, calculated</Text>
              <Icon name={f.showExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={Palette.muted} />
            </Pressable>
            {f.showExpanded ? <MarkerGroups markers={f.expanded} f={f} /> : null}
          </View>
        ) : null}
        {f.extraMarkers.length > 0 ? (
          <View className="gap-3 border-t border-border pt-3">
            <Text className="text-xs font-semibold uppercase text-muted">Also on this report</Text>
            {f.extraMarkers.map((mk) => (
              <MarkerField key={mk.key} mk={mk} f={f} />
            ))}
          </View>
        ) : null}
        {f.picking ? (
          <AddMarkerPicker markers={f.pickable} onPick={f.addExtra} onCreate={f.createExtra} onCancel={() => f.setPicking(false)} />
        ) : (
          <MintButton label="Add another marker" icon="plus" variant="ghost" onPress={() => f.setPicking(true)} />
        )}
        <FieldInput label="Note (optional)" value={f.note} onChangeText={f.setNote} multiline placeholder="Anything about this draw" />
      </View>
    </Sheet>
  );
}
