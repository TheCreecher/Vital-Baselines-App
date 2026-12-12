import { View } from 'react-native';

import { Chip } from '@/components/chip';
import type { MealSlot } from '@/features/nutrition/types/nutrition';

type SlotChipsProps = {
  slots: MealSlot[];
  value: string;
  onChange: (slot: MealSlot) => void;
};

export function SlotChips({ slots, value, onChange }: SlotChipsProps) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {slots.map((s) => (
        <Chip key={s.id} label={s.label ? `${s.name} · ${s.label}` : s.name} selected={value === s.id} onPress={() => onChange(s)} />
      ))}
    </View>
  );
}
