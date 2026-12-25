import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { MarkerPicker } from '@/features/labs/components/marker-picker';
import type { RowCheck } from '@/features/labs/hooks/use-lab-import';
import type { ImportRow } from '@/features/labs/types/lab-import';
import type { MarkerDef } from '@/features/labs/types/labs';
import { cn } from '@/lib/cn';

interface Props {
  row: ImportRow;
  check: RowCheck | undefined;
  markers: MarkerDef[];
  mapping: boolean;
  search: string;
  onSearch: (s: string) => void;
  onToggle: () => void;
  onOpenMap: () => void;
  onMap: (key: string | undefined) => void;
  onChange: (patch: Partial<ImportRow>) => void;
}

/** One reviewed result: tick to include, map it to a test, and correct the value, unit or printed range. */
export function ImportRowCard({ row, check, markers, mapping, search, onSearch, onToggle, onOpenMap, onMap, onChange }: Props) {
  const blocked = !check?.ok;
  const checked = row.included && !blocked;
  const qualitative = row.textValue !== undefined;
  const printed = row.printedName.trim();
  return (
    <View className={cn('gap-2 rounded-xl border p-3', checked ? 'border-mint' : 'border-border', 'bg-inset')}>
      <View className="flex-row items-start gap-2.5">
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled: blocked && !row.included }}
          accessibilityLabel={`Include ${printed || 'added row'}`}
          onPress={onToggle}
          className={cn('size-6 items-center justify-center rounded-md border', checked ? 'border-mint bg-mint' : 'border-border bg-field')}>
          {checked ? <Icon name="check" size={16} color={Palette.onAccent} /> : null}
        </Pressable>
        <View className="flex-1 gap-0.5">
          <Text className="text-xs text-muted">Result as printed: {printed || 'Added by hand'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Map to a test" onPress={onOpenMap} className="flex-row items-center gap-1">
            <Text className={cn('text-sm font-semibold', check?.marker ? 'text-foreground' : 'text-amber')}>{check?.marker ? check.marker.label : 'Map to…'}</Text>
            <Icon name={mapping ? 'chevron-up' : 'swap-horizontal'} size={14} color={Palette.lavender} />
          </Pressable>
        </View>
        {row.flag ? <Text className="rounded-full bg-field px-2 py-0.5 text-xs text-muted">Report flag / marker {row.flag}</Text> : null}
      </View>

      {row.candidates && row.candidates.length > 1 && !mapping ? (
        <View className="flex-row flex-wrap gap-2">
          {row.candidates.map((key) => {
            const mk = markers.find((x) => x.key === key);
            const on = row.markerKey === key;
            return mk ? (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${mk.label}, ${mk.unit}`}
                onPress={() => onMap(key)}
                className={cn('rounded-full border-2 px-3 py-1.5', on ? 'border-mint bg-mint' : 'border-border bg-field')}>
                <Text className={cn('text-sm font-semibold', on ? 'text-on-accent' : 'text-foreground')}>
                  {mk.label} · {mk.unit}
                </Text>
              </Pressable>
            ) : null;
          })}
        </View>
      ) : null}

      {mapping ? <MarkerPicker markers={markers} search={search} onSearch={onSearch} selected={row.markerKey} onPick={onMap} /> : null}

      <View className="flex-row gap-2">
        <FieldInput
          className="flex-1"
          label={qualitative ? 'Result as printed' : row.comparator ? `Result as printed (${row.comparator})` : 'Result as printed'}
          value={qualitative ? row.textValue ?? '' : row.valueText}
          onChangeText={(t) => (qualitative ? onChange({ textValue: t }) : onChange({ valueText: t }))}
          numeric={!qualitative}
          placeholder={qualitative ? 'Nonreactive' : 'e.g. 95'}
        />
        <FieldInput
          className="flex-1"
          label="Unit as printed"
          value={row.unit}
          onChangeText={(unit) => onChange({ unit })}
          placeholder={check?.marker?.unit ?? 'unit'}
          hint={check?.unitNote}
        />
      </View>
      <FieldInput
        label="Printed reference range"
        value={row.rangeText}
        onChangeText={(rangeText) => onChange({ rangeText })}
        placeholder="e.g. 65-99 or < 200"
        hint={check?.rangeReads ? `Saved as ${check.rangeReads}` : undefined}
      />
      {row.comparator && !qualitative ? (
        <Text className="text-xs text-muted">The report shows “{row.comparator} {row.valueText}”. The number is saved; the sign is noted with the printed reference range.</Text>
      ) : null}
      {check?.problem ? <Text className="text-xs text-amber">{check.problem}</Text> : null}
    </View>
  );
}
