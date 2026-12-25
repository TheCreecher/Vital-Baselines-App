import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Pressable } from '@/components/pressable';
import { ParseBadge } from '@/features/nutrition/components/parse-badge';
import type { ParsedRow, ReviewState } from '@/features/nutrition/types/parse';
import { rowBaseValue } from '@/features/nutrition/utils/parse/parse-result';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';

type PasteRowProps = {
  row: ParsedRow;
  review: ReviewState;
  onEdit?: (id: string, value: string | undefined) => void;
  onToggleExcluded?: (id: string) => void;
  onToggleDV?: (id: string) => void;
  onPickForm?: (id: string, form: string) => void;
  /** This value was prefilled from a remembered correction. */
  remembered?: boolean;
  onUndoRemembered?: () => void;
};

/** One metric read from the paste: editable value, its unit, how it was read, and the line it came from. */
export function PasteRow({ row, review, onEdit, onToggleExcluded, onToggleDV, onPickForm, remembered, onUndoRemembered }: PasteRowProps) {
  const base = rowBaseValue(row, review);
  const excluded = !!review.excluded[row.id];
  const dvOnly = row.badges.includes('dvOnly');
  const converting = dvOnly && !!review.dvConvert[row.id];
  const text = review.edits[row.id] ?? (base === undefined ? '' : trimNumber(base, 3));
  const scaled = base === undefined || review.multiplier === 1 ? null : base * review.multiplier;
  const pickedForm = review.formPick[row.id] ?? row.suggestedForm ?? row.forms?.[0]?.id;
  const badges = row.badges.filter((b) => b !== 'dvOnly' || !converting);

  return (
    <View className={cn('gap-2 py-3', excluded ? 'opacity-50' : '')}>
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-sm font-semibold text-foreground">{row.label}</Text>
          <View className="flex-row flex-wrap gap-1">
            {badges.map((b) => (
              <ParseBadge key={b} badge={b} />
            ))}
            {converting ? <ParseBadge badge="converted" label="converted from %DV" /> : null}
            {remembered ? <ParseBadge badge="inferred" label="remembered correction" /> : null}
            {!remembered && review.edits[row.id] !== undefined ? <ParseBadge badge="inferred" label="edited" /> : null}
          </View>
        </View>
        {row.derived ? (
          <Text className="text-sm font-semibold text-lavender">
            {base === undefined ? '—' : trimNumber(base, 2)} {row.unit}
          </Text>
        ) : (
          <FieldInput
            className="w-32"
            value={text}
            onChangeText={(t) => onEdit?.(row.id, t)}
            numeric
            unit={row.unit}
            placeholder={dvOnly ? '—' : '0'}
          />
        )}
      </View>
      {scaled === null ? null : (
        <Text className="text-xs text-muted">
          Logged at × {trimNumber(review.multiplier, 2)}: {trimNumber(scaled, 2)} {row.unit}
        </Text>
      )}
      {remembered ? (
        <View className="flex-row flex-wrap gap-2">
          <Chip label="Undo remembered correction" tone="indigo" onPress={() => onUndoRemembered?.()} />
        </View>
      ) : null}
      {row.forms && row.rawIU ? (
        <View className="gap-1.5">
          <Text className="text-xs text-muted">IU depends on the form. Which one is on the label?</Text>
          <View className="flex-row flex-wrap gap-2">
            {row.forms.map((f) => (
              <Chip key={f.id} label={f.label} tone="indigo" selected={pickedForm === f.id} onPress={() => onPickForm?.(row.id, f.id)} />
            ))}
          </View>
        </View>
      ) : null}
      {dvOnly && row.dvAmount !== undefined ? (
        <Chip
          label={converting ? `Using FDA daily value: ${trimNumber(row.dvAmount, 2)} ${row.unit}` : `Convert ${row.dv ?? ''}% with the FDA daily value`}
          tone="mint"
          selected={converting}
          onPress={() => onToggleDV?.(row.id)}
        />
      ) : null}
      {row.notes.filter((n) => !n.startsWith('%DV only')).map((n) => (
        <Text key={n} className="text-xs text-muted">
          {n}
        </Text>
      ))}
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 text-xs text-dim" numberOfLines={2}>
          “{row.line.trim()}”
        </Text>
        {row.derived ? (
          <Text className="text-xs text-dim">Calculated, not stored</Text>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => onToggleExcluded?.(row.id)} className="px-1 py-1">
            <Text className="text-xs font-semibold text-sky">{excluded ? 'Include' : 'Leave out'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
