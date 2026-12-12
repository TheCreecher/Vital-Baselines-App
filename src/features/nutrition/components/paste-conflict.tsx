import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import type { ParsedRow, ReviewState } from '@/features/nutrition/types/parse';
import { rowBaseValue } from '@/features/nutrition/utils/parse/parse-result';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';

type PasteConflictProps = {
  metric: string;
  rows: ParsedRow[];
  review: ReviewState;
  onPick: (key: string, id: string) => void;
};

/** The same metric printed twice with different amounts: both side by side, the user keeps one. */
export function PasteConflict({ metric, rows, review, onPick }: PasteConflictProps) {
  const kept = review.conflictPick[metric] ?? rows[0]?.id;
  return (
    <View className="gap-2 py-3">
      <Text className="text-sm font-semibold text-foreground">{rows[0]?.label ?? metric} · printed twice</Text>
      <View className="flex-row gap-2">
        {rows.map((r) => {
          const v = rowBaseValue(r, review);
          const on = kept === r.id;
          return (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onPick(metric, r.id)}
              className={cn('flex-1 gap-1 rounded-xl border px-3 py-2.5', on ? 'border-violet bg-inset' : 'border-border')}>
              <Text className={cn('text-base font-bold', on ? 'text-foreground' : 'text-muted')}>
                {v === undefined ? '—' : trimNumber(v, 2)} {r.unit}
              </Text>
              <Text className="text-xs text-dim" numberOfLines={2}>
                “{r.line.trim()}”
              </Text>
              <Text className={cn('text-xs font-semibold', on ? 'text-violet' : 'text-muted')}>{on ? 'Keeping this' : 'Keep this'}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
