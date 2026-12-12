import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Pressable } from '@/components/pressable';
import type { ParseTarget, UnmatchedLine } from '@/features/nutrition/types/parse';
import { labelTextOf } from '@/features/nutrition/utils/parse/parse-text';

type PasteUnmatchedProps = {
  line: UnmatchedLine;
  targets: ParseTarget[];
  onMap: (line: UnmatchedLine, key: string, remember: boolean) => boolean;
};

/** A line the reader couldn't place. Never dropped: shown with a "Map to…" picker built in place. */
export function PasteUnmatched({ line, targets, onMap }: PasteUnmatchedProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [remember, setRemember] = useState(true);
  const [failed, setFailed] = useState(false);
  const q = query.trim().toLowerCase();
  const matches = targets.filter((t) => q === '' || t.label.toLowerCase().includes(q) || t.key.includes(q)).slice(0, 14);
  const alias = labelTextOf(line.line);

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
          <View className="flex-row flex-wrap gap-2">
            {matches.map((t) => (
              <Chip
                key={t.key}
                label={`${t.label} (${t.unit})`}
                onPress={() => {
                  const ok = onMap(line, t.key, remember && alias !== '');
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
        </View>
      ) : null}
    </View>
  );
}
