import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { DEFAULT_TARGETS, MICROS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Targets } from '@/features/nutrition/types/nutrition';
import { parseNumber, trimNumber } from '@/lib/units';

const MAIN: { key: 'calories' | 'protein' | 'netCarbs' | 'fat' | 'fiber'; label: string; unit: string }[] = [
  { key: 'calories', label: 'Calories', unit: 'cal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'netCarbs', label: 'Net carbs', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
];

export function TargetsSheet({ open, onClose, profileID, targets }: { open: boolean; onClose: () => void; profileID: string; targets: Targets }) {
  if (!open) return null;
  return <Body onClose={onClose} profileID={profileID} targets={targets} />;
}

function Body({ onClose, profileID, targets }: { onClose: () => void; profileID: string; targets: Targets }) {
  const setTargets = useNutritionStore((s) => s.setTargets);
  const [form, setForm] = useState<Record<string, string>>(() => {
    const f: Record<string, string> = {};
    for (const m of MAIN) f[m.key] = trimNumber(targets[m.key], 1);
    for (const m of MICROS) f[m.key + '_micro'] = trimNumber(targets.micros[m.key] ?? DEFAULT_TARGETS.micros[m.key] ?? 0, 2);
    return f;
  });
  const save = () => {
    const micros: Record<string, number> = {};
    for (const m of MICROS) micros[m.key] = parseNumber(form[m.key + '_micro']) ?? targets.micros[m.key] ?? 0;
    const next: Targets = { ...targets, micros };
    for (const m of MAIN) next[m.key] = parseNumber(form[m.key]) ?? targets[m.key];
    setTargets(profileID, next);
    onClose();
  };
  const field = (key: string, label: string, unit: string) => (
    <View key={key} className="w-1/2 pr-2">
      <FieldInput label={label} unit={unit} numeric value={form[key]} onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))} />
    </View>
  );
  return (
    <Sheet open onClose={onClose} title="Daily targets" subtitle="Net carbs = total carbs − soluble − insoluble fiber." footer={<MintButton label="Save targets" icon="check" onPress={save} />}>
      <View className="flex-row flex-wrap gap-y-3">{MAIN.map((m) => field(m.key, m.label, m.unit))}</View>
      <Text className="text-sm font-semibold text-foreground">Micronutrients</Text>
      <View className="flex-row flex-wrap gap-y-3">{MICROS.map((m) => field(m.key + '_micro', m.label, m.unit))}</View>
      <MintButton label="Reset to defaults" variant="ghost" icon="restore" onPress={() => { setTargets(profileID, DEFAULT_TARGETS); onClose(); }} />
    </Sheet>
  );
}
