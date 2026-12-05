import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { KCAL } from '@/features/nutrition/utils/plan';
import { formatNumber, parseNumber, trimNumber } from '@/lib/units';

type MacroKey = 'protein' | 'netCarbs' | 'fat';
type Kind = 'g' | 'pct' | 'kcal';
type Grams = Record<MacroKey, number>;

const ROWS: { key: MacroKey; label: string; k: number }[] = [
  { key: 'protein', label: 'Protein', k: KCAL.protein },
  { key: 'netCarbs', label: 'Net carbs', k: KCAL.carbs },
  { key: 'fat', label: 'Fat', k: KCAL.fat },
];

/** Type grams, percent of calories, or calories; the other two follow. */
export function CustomMacroTable({ calories, grams, onChange }: { calories: number; grams: Grams; onChange: (g: Grams) => void }) {
  const [editing, setEditing] = useState<{ key: MacroKey; kind: Kind; text: string } | null>(null);
  const cal = Math.max(1, calories);
  const shown = (key: MacroKey, kind: Kind, k: number) => {
    if (editing?.key === key && editing.kind === kind) return editing.text;
    const g = grams[key];
    if (kind === 'g') return trimNumber(g, 0);
    if (kind === 'kcal') return trimNumber(g * k, 0);
    return trimNumber(((g * k) / cal) * 100, 1);
  };
  const type = (key: MacroKey, kind: Kind, k: number) => (text: string) => {
    setEditing({ key, kind, text });
    const v = parseNumber(text);
    if (v === undefined) return;
    const g = kind === 'g' ? v : kind === 'kcal' ? v / k : (cal * v) / 100 / k;
    onChange({ ...grams, [key]: Math.max(0, Math.round(g)) });
  };
  const total = ROWS.reduce((sum, r) => sum + grams[r.key] * r.k, 0);
  return (
    <View className="gap-3 rounded-2xl bg-inset p-3">
      <Text className="text-xs font-semibold text-foreground">Custom macros</Text>
      {ROWS.map((r) => (
        <View key={r.key} className="gap-1">
          <Text className="text-xs text-muted">{r.label}</Text>
          <View className="flex-row gap-2">
            <FieldInput className="flex-1" unit="g" numeric value={shown(r.key, 'g', r.k)} onChangeText={type(r.key, 'g', r.k)} />
            <FieldInput className="flex-1" unit="%" numeric value={shown(r.key, 'pct', r.k)} onChangeText={type(r.key, 'pct', r.k)} />
            <FieldInput className="flex-1" unit="kcal" numeric value={shown(r.key, 'kcal', r.k)} onChangeText={type(r.key, 'kcal', r.k)} />
          </View>
        </View>
      ))}
      <Text className="text-xs text-muted">
        Total macro kcal: {formatNumber(total)} of {formatNumber(calories)} ({formatNumber((total / cal) * 100)}%)
      </Text>
    </View>
  );
}
