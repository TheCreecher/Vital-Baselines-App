import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { DayChips } from '@/features/nutrition/components/day-chips';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot } from '@/features/nutrition/types/nutrition';
import { parseNumber } from '@/lib/units';

type QuickLogSheetProps = {
  open: boolean;
  onClose: () => void;
  profileID: string;
  slots: MealSlot[];
  slotID?: string;
  defaultAt: Date;
};

export function QuickLogSheet(props: QuickLogSheetProps) {
  if (!props.open) return null;
  return <QuickLogBody {...props} />;
}

function QuickLogBody({ open, onClose, profileID, slots, slotID, defaultAt }: QuickLogSheetProps) {
  const addMeal = useNutritionStore((s) => s.addMeal);
  const [name, setName] = useState('');
  const [cal, setCal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [slot, setSlot] = useState(slotID ?? slots[0]?.id ?? '');
  const [at, setAt] = useState(defaultAt);
  const calories = parseNumber(cal);

  const pickDay = (d: Date) => {
    const next = new Date(d);
    next.setHours(at.getHours(), at.getMinutes(), 0, 0);
    setAt(next > new Date() ? new Date() : next);
  };

  const save = () => {
    Keyboard.dismiss();
    if (calories === undefined) return;
    const now = new Date().toISOString();
    addMeal({
      profileID,
      slotID: slot,
      name: name.trim() || 'Rough log',
      eatenAt: at.toISOString(),
      source: 'quick',
      flags: ['rough'],
      createdAt: now,
      updatedAt: now,
      calories,
      protein: parseNumber(protein) ?? 0,
      carbs: parseNumber(carbs) ?? 0,
      fat: parseNumber(fat) ?? 0,
      fiberSoluble: 0,
      fiberInsoluble: 0,
      micros: {},
    });
    Presets.System.notificationSuccess();
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Quick log"
      subtitle="A rough estimate when you don't have the label. It's marked “rough” and can be edited later."
      footer={<MintButton label="Log rough estimate" icon="lightning-bolt" onPress={save} disabled={calories === undefined} />}>
      <View className="flex-row gap-2">
        <FieldInput className="flex-1" label="Calories" value={cal} onChangeText={setCal} numeric unit="cal" placeholder="e.g. 650" autoFocus />
        <FieldInput className="flex-1" label="Protein" value={protein} onChangeText={setProtein} numeric unit="g" placeholder="0" />
      </View>
      <View className="flex-row gap-2">
        <FieldInput className="flex-1" label="Total carbs (optional)" value={carbs} onChangeText={setCarbs} numeric unit="g" placeholder="0" />
        <FieldInput className="flex-1" label="Fat (optional)" value={fat} onChangeText={setFat} numeric unit="g" placeholder="0" />
      </View>
      <FieldInput label="What was it? (optional)" value={name} onChangeText={setName} placeholder="e.g. Truck stop burger" />
      <View className="gap-2">
        <Text className="text-xs text-muted">Slot</Text>
        <View className="flex-row flex-wrap gap-2">
          {slots.map((s) => (
            <Chip key={s.id} label={s.label ? `${s.name} · ${s.label}` : s.name} selected={slot === s.id} onPress={() => setSlot(s.id)} />
          ))}
        </View>
      </View>
      <View className="gap-2">
        <DateField label="Eaten at" value={at} onChange={(d) => setAt(d > new Date() ? new Date() : d)} mode="datetime" maximumDate={new Date()} />
        <DayChips value={at} onPick={pickDay} />
      </View>
    </Sheet>
  );
}
