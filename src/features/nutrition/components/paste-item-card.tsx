import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { PasteConflict } from '@/features/nutrition/components/paste-conflict';
import { PasteRow } from '@/features/nutrition/components/paste-row';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import type { LiveItem } from '@/features/nutrition/hooks/use-multi-paste-review';
import { netCarbs } from '@/features/nutrition/store/nutrition-store';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';

type PasteItemCardProps = {
  item: LiveItem;
  position: number;
  total: number;
  ingredient: boolean;
  onName: (name: string) => void;
  onToggleIncluded: () => void;
  onMultiplier: (m: number) => void;
  onEdit: (rowID: string, value: string | undefined) => void;
  onToggleExcluded: (rowID: string) => void;
  onToggleDV: (rowID: string) => void;
  onPickForm: (rowID: string, form: string) => void;
  onPickConflict: (key: string, rowID: string) => void;
};

/** One food from a multi-food paste: its name, servings, totals, include toggle, and its own values. */
export function PasteItemCard({ item, position, total, ingredient, onName, onToggleIncluded, onMultiplier, onEdit, onToggleExcluded, onToggleDV, onPickForm, onPickConflict }: PasteItemCardProps) {
  const [open, setOpen] = useState(false);
  const { nutrients, count } = item.out;
  const printed = item.result.rows.filter((r) => !r.derived);
  const plain = printed.filter((r) => !r.badges.includes('conflict'));
  const conflictKeys = [...new Set(printed.filter((r) => r.badges.includes('conflict')).map((r) => r.key))];
  const m = item.review.multiplier;
  const off = !item.included;

  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2">
        <Text className={cn('flex-1 text-xs font-semibold uppercase', off ? 'text-dim' : 'text-muted')}>
          Food {position} of {total}
          {off ? ' · left out' : ''}
        </Text>
        <Chip label={off ? 'Left out' : 'Included'} tone="mint" selected={!off} onPress={onToggleIncluded} />
      </View>
      <Card>
        <View className={cn('gap-3', off ? 'opacity-50' : '')}>
          <FieldInput label={ingredient ? 'Ingredient' : 'Name'} value={item.name} onChangeText={onName} placeholder="Food name" />
          <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
            <Text className="text-sm font-semibold text-foreground">
              {count === 0 ? 'No amounts read' : `${Math.round(nutrients.calories)} cal · ${trimNumber(nutrients.protein, 1)} g protein`}
            </Text>
            {count === 0 ? null : (
              <Text className="text-xs text-muted">
                {trimNumber(nutrients.carbs, 1)} g carbs · {trimNumber(netCarbs(nutrients), 1)} g net · {trimNumber(nutrients.fat, 1)} g fat
                {m === 1 ? '' : ` · at × ${trimNumber(m, 2)}`}
              </Text>
            )}
          </View>
          <ServingMultiplier serving={item.result.serving} value={m} onChange={onMultiplier} label={ingredient ? 'Servings in the recipe' : 'Servings eaten'} />
          <View className="flex-row flex-wrap gap-2">
            <Chip label={open ? 'Hide values' : `Check ${count} value${count === 1 ? '' : 's'}`} tone="indigo" selected={open} onPress={() => setOpen(!open)} />
          </View>
          {item.result.unmatched.length > 0 ? (
            <Text className="text-xs text-amber">
              {item.result.unmatched.length} line{item.result.unmatched.length === 1 ? '' : 's'} not matched for this food. Use “Read as one food instead” to map {item.result.unmatched.length === 1 ? 'it' : 'them'}.
            </Text>
          ) : null}
        </View>
      </Card>
      {open && conflictKeys.length > 0 ? (
        <Card list>
          {conflictKeys.map((key) => (
            <PasteConflict key={key} metric={key} rows={printed.filter((r) => r.key === key && r.badges.includes('conflict'))} review={item.review} onPick={onPickConflict} />
          ))}
        </Card>
      ) : null}
      {open && plain.length > 0 ? (
        <Card list>
          {plain.map((row) => (
            <PasteRow key={row.id} row={row} review={item.review} onEdit={onEdit} onToggleExcluded={onToggleExcluded} onToggleDV={onToggleDV} onPickForm={onPickForm} />
          ))}
        </Card>
      ) : null}
    </View>
  );
}
