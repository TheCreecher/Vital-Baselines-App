import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { markersFor, useLabsStore } from '@/features/labs/store/labs-store';
import type { PanelID, RefRange } from '@/features/labs/types/labs';
import { panelByID } from '@/features/labs/utils/lab-catalog';
import { fmtRange, markerSpec } from '@/features/labs/utils/lab-display';
import { parseRange } from '@/features/labs/utils/lab-import/parse-range';
import { effectiveRange } from '@/features/labs/store/labs-store';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import { parseNumber } from '@/lib/units';

/** Enter one dated test for a panel. Values are typed in display units and stored canonically. */
export function ResultSheet({ panelID, onClose }: { panelID: PanelID | null; onClose: () => void }) {
  const profile = useActiveProfile();
  const units = useUnits();
  const custom = useLabsStore((s) => s.customMarkers);
  const overrides = useLabsStore((s) => s.ranges[profile.id]);
  const addResult = useLabsStore((s) => s.addResult);
  const [date, setDate] = useState(new Date());
  const [fasting, setFasting] = useState('');
  const [text, setText] = useState<Record<string, string>>({});
  const [printed, setPrinted] = useState<Record<string, string>>({});
  const id = panelID ?? 'cmp';
  const markers = markersFor(id, custom, profile.id);
  const filled = Object.values(text).some((t) => parseNumber(t) !== undefined);
  const close = () => {
    setText({});
    setPrinted({});
    setDate(new Date());
    setFasting('');
    onClose();
  };
  const save = () => {
    const values: Record<string, number> = {};
    const refs: Record<string, RefRange> = {};
    for (const mk of markers) {
      const n = parseNumber(text[mk.key] ?? '');
      if (n === undefined) continue;
      const spec = markerSpec(mk, units);
      values[mk.key] = spec.fromDisplay(n);
      const ref = parseRange(printed[mk.key] ?? '');
      if (!ref) continue;
      refs[mk.key] = {
        ...ref,
        ...(ref.low !== undefined ? { low: spec.fromDisplay(ref.low) } : {}),
        ...(ref.high !== undefined ? { high: spec.fromDisplay(ref.high) } : {}),
      };
    }
    const fh = Number.parseFloat(fasting);
    addResult({
      profileID: profile.id,
      panelID: id,
      date: date.toISOString(),
      values,
      ...(Object.keys(refs).length > 0 ? { refs } : {}),
      ...(Number.isFinite(fh) ? { fastingHours: fh } : {}),
    });
    Presets.System.notificationSuccess();
    close();
  };
  return (
    <Sheet open={panelID !== null} onClose={close} title={`New ${panelByID(id).short} results`} subtitle="Leave a field blank if it wasn't tested." footer={<MintButton label="Save results" icon="check" onPress={save} disabled={!filled} />}>
      <View className="gap-3">
        <DateField label="Test date" value={date} onChange={setDate} maximumDate={new Date()} />
        <FieldInput label="Fasting hours at draw" value={fasting} onChangeText={setFasting} numeric unit="h" placeholder="12" />
        {markers.length === 0 ? <Text className="text-xs text-muted">Add a biomarker to this panel first.</Text> : null}
        {markers.map((mk) => {
          const spec = markerSpec(mk, units);
          const hasValue = (text[mk.key] ?? '').trim() !== '';
          return (
            <View key={mk.key} className="gap-2">
              <FieldInput
                label={mk.label}
                hint={`Range ${fmtRange(effectiveRange(mk, overrides), spec)}`}
                value={text[mk.key] ?? ''}
                onChangeText={(t) => setText({ ...text, [mk.key]: t })}
                numeric
                unit={spec.label}
              />
              {hasValue ? (
                <FieldInput
                  label="Printed range (optional)"
                  hint={`As shown on your report, in ${spec.label || 'the same units'}`}
                  value={printed[mk.key] ?? ''}
                  onChangeText={(t) => setPrinted({ ...printed, [mk.key]: t })}
                  placeholder="e.g. < 200 or 3.5–5.1"
                />
              ) : null}
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}
