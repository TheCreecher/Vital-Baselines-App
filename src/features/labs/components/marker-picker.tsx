import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { Pressable } from '@/components/pressable';
import type { MarkerDef } from '@/features/labs/types/labs';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import { foldName } from '@/features/labs/utils/lab-import/normalize';

interface Props {
  markers: MarkerDef[];
  search: string;
  onSearch: (s: string) => void;
  selected?: string;
  onPick: (key: string | undefined) => void;
}

function matches(mk: MarkerDef, q: string): boolean {
  if (q === '') return true;
  return [mk.label, mk.short ?? '', mk.unit, ...(mk.aliases ?? [])].some((n) => foldName(n).includes(q));
}

/** Inline, grouped and searchable test list for "Map to…". Inline because a second modal over a sheet is unreliable on iOS. */
export function MarkerPicker({ markers, search, onSearch, selected, onPick }: Props) {
  const q = foldName(search);
  const groups = PANELS.map((p) => ({ panel: p, list: markers.filter((mk) => mk.panelID === p.id && matches(mk, q)) })).filter((g) => g.list.length > 0);
  return (
    <View className="gap-2 rounded-xl border border-border bg-field p-2.5">
      <FieldInput value={search} onChangeText={onSearch} placeholder="Search tests, e.g. LDL or ALT" autoFocus />
      {groups.length === 0 ? <Text className="py-1 text-xs text-muted">No test matches “{search}”.</Text> : null}
      {groups.map((g) => (
        <View key={g.panel.id} className="gap-0.5">
          <Text className="text-xs font-semibold uppercase text-muted">{g.panel.short}</Text>
          {g.list.map((mk) => (
            <Pressable key={mk.key} accessibilityRole="button" accessibilityState={{ selected: selected === mk.key }} onPress={() => onPick(mk.key)} className="flex-row items-center gap-2 py-1.5">
              <Text className={selected === mk.key ? 'flex-1 text-sm font-semibold text-mint' : 'flex-1 text-sm text-foreground'}>{mk.label}</Text>
              <Text className="text-xs text-muted">{mk.unit}</Text>
            </Pressable>
          ))}
        </View>
      ))}
      <Pressable accessibilityRole="button" onPress={() => onPick(undefined)} className="border-t border-border pt-2">
        <Text className="text-xs font-semibold text-rose">Don't import this row</Text>
      </Pressable>
    </View>
  );
}
