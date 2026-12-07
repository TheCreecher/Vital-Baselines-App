import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import type { MarkerDef } from '@/features/labs/types/labs';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import { foldName } from '@/features/labs/utils/lab-import/normalize';

interface Props {
  markers: MarkerDef[];
  onPick: (key: string) => void;
  onCreate: (label: string, unit: string) => void;
  onCancel: () => void;
}

function matches(mk: MarkerDef, q: string): boolean {
  if (q === '') return true;
  return [mk.label, mk.short ?? '', ...(mk.aliases ?? [])].some((n) => foldName(n).includes(q));
}

/** Inline searchable list of tests outside the current panel, plus a custom test. Inline because a modal over a sheet is unreliable on iOS. */
export function AddMarkerPicker({ markers, onPick, onCreate, onCancel }: Props) {
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [unit, setUnit] = useState('');
  const q = foldName(search);
  const groups = PANELS.map((p) => ({ panel: p, list: markers.filter((mk) => mk.panelID === p.id && matches(mk, q)).slice(0, 12) })).filter((g) => g.list.length > 0);
  if (creating) {
    return (
      <View className="gap-2 rounded-xl border border-border bg-field p-3">
        <Text className="text-sm font-semibold text-foreground">Create custom marker</Text>
        <View className="flex-row gap-2">
          <FieldInput className="flex-1" label="Name" value={search} onChangeText={setSearch} placeholder="Homocysteine" />
          <FieldInput className="w-24" label="Unit" value={unit} onChangeText={setUnit} placeholder="µmol/L" />
        </View>
        <MintButton label="Add to this test" icon="plus" variant="indigo" disabled={search.trim() === ''} onPress={() => onCreate(search.trim(), unit.trim())} />
        <MintButton label="Back to search" variant="ghost" onPress={() => setCreating(false)} />
      </View>
    );
  }
  return (
    <View className="gap-2 rounded-xl border border-border bg-field p-2.5">
      <FieldInput value={search} onChangeText={setSearch} placeholder="Search, e.g. Uric Acid, Ferritin, PSA" autoFocus />
      {groups.length === 0 ? <Text className="py-1 text-xs text-muted">No test matches “{search}”.</Text> : null}
      {groups.map((g) => (
        <View key={g.panel.id} className="gap-0.5">
          <Text className="text-xs font-semibold uppercase text-muted">{g.panel.short}</Text>
          {g.list.map((mk) => (
            <Pressable key={mk.key} accessibilityRole="button" onPress={() => onPick(mk.key)} className="flex-row items-center gap-2 py-1.5">
              <Text className="flex-1 text-sm text-foreground">{mk.label}</Text>
              <Text className="text-xs text-muted">{mk.unit}</Text>
            </Pressable>
          ))}
        </View>
      ))}
      <Pressable accessibilityRole="button" onPress={() => setCreating(true)} className="flex-row items-center gap-2 border-t border-border pt-2">
        <Icon name="plus-circle-outline" size={18} color={Palette.indigo} />
        <Text className="flex-1 text-sm font-semibold text-foreground">Create custom marker{search.trim() !== '' ? ` “${search.trim()}”` : ''}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onCancel} className="pt-1">
        <Text className="text-xs font-semibold text-muted">Close</Text>
      </Pressable>
    </View>
  );
}
