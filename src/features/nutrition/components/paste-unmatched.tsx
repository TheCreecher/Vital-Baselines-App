import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Pressable } from '@/components/pressable';
import type { CorrectionMemory } from '@/features/nutrition/types/nutrition';
import type { ParseTarget, UnmatchedLine } from '@/features/nutrition/types/parse';
import { metricLabel } from '@/features/nutrition/utils/correction-memory';
import { firstAmountOf, labelTextOf } from '@/features/nutrition/utils/parse/parse-text';
import type { PrintedUnit } from '@/features/nutrition/utils/parse/units';
import { parseNumber, trimNumber } from '@/lib/units';

type PasteUnmatchedProps = {
  line: UnmatchedLine;
  targets: ParseTarget[];
  onMap: (line: UnmatchedLine, key: string, remember: boolean, override?: { value: number; unit?: PrintedUnit }) => boolean;
  onServing: (line: UnmatchedLine) => boolean;
  onIgnore: (line: UnmatchedLine) => void;
  /** A remembered correction for this line, offered as a chip rather than applied on its own. */
  remembered?: CorrectionMemory;
  onUseRemembered?: () => boolean;
};

const UNITS: PrintedUnit[] = ['g', 'mg', 'µg', 'kcal', 'ml', 'IU', '%'];

/** A line the reader couldn't place. Never dropped: shown with a "Map to…" picker built in place. */
export function PasteUnmatched({ line, targets, onMap, onServing, onIgnore, remembered, onUseRemembered }: PasteUnmatchedProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [remember, setRemember] = useState(true);
  const [failed, setFailed] = useState(false);
  const first = firstAmountOf(line.line);
  const [value, setValue] = useState(first ? String(first.value) : '');
  const [unit, setUnit] = useState<PrintedUnit | undefined>(first?.unit);
  const q = query.trim().toLowerCase();
  const matches = targets.filter((t) => q === '' || t.label.toLowerCase().includes(q) || t.key.includes(q)).slice(0, 14);
  const alias = labelTextOf(line.line);
  const override = () => {
    const n = parseNumber(value);
    return n === undefined ? undefined : { value: n, unit };
  };

  return (
    <View className="gap-2 py-3">
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 text-sm text-foreground" numberOfLines={3}>
          {line.line.trim()}
        </Text>
        {line.hasNumber ? (
          <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} className="px-1 py-1">
            <Text className="text-xs font-semibold text-sky">{open ? 'Cancel' : 'Map to…'}</Text>
          </Pressable>
        ) : (
          <Text className="text-xs text-dim">No amount</Text>
        )}
      </View>
      {open ? (
        <View className="gap-2">
          {remembered ? (
            <Chip
              label={`Use remembered: ${metricLabel(remembered.canonicalKey)} ${trimNumber(remembered.editedValue, 2)} ${remembered.editedUnit}`}
              tone="mint"
              onPress={() => {
                const ok = onUseRemembered?.() ?? false;
                setFailed(!ok);
                if (ok) setOpen(false);
              }}
            />
          ) : null}
          <View className="flex-row items-end gap-2">
            <FieldInput className="flex-1" label="Value" value={value} onChangeText={setValue} numeric placeholder="0" />
            <View className="flex-1 gap-1">
              <Text className="text-xs text-muted">Unit</Text>
              <View className="flex-row flex-wrap gap-1.5">
                {UNITS.map((u) => (
                  <Chip key={u} label={u} selected={unit === u} onPress={() => setUnit(unit === u ? undefined : u)} />
                ))}
              </View>
            </View>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {matches.map((t) => (
              <Chip
                key={t.key}
                label={`${t.label} (${t.unit})`}
                onPress={() => {
                  const ok = onMap(line, t.key, remember && alias !== '', override());
                  setFailed(!ok);
                }}
              />
            ))}
          </View>
          {alias === '' ? null : (
            <Chip
              label={remember ? `Remember “${alias}” for future pastes` : `Just this once`}
              tone="mint"
              selected={remember}
              onPress={() => setRemember(!remember)}
            />
          )}
          {/* The search field sits below its results, so the keyboard never covers the chips. */}
          <FieldInput value={query} onChangeText={setQuery} placeholder="Find a metric (e.g. omega-3, choline)" />
          {failed ? <Text className="text-xs text-amber">No amount on this line could be read as that metric.</Text> : null}
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="Use as serving info"
              tone="indigo"
              onPress={() => {
                const ok = onServing(line);
                setFailed(!ok);
                if (ok) setOpen(false);
              }}
            />
            <Chip
              label="Ignore line"
              onPress={() => {
                onIgnore(line);
                setOpen(false);
              }}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
