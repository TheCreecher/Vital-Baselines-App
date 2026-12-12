import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot, Nutrients, SavedMeal } from '@/features/nutrition/types/nutrition';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
import { confirmDelete } from '@/lib/confirm';
import { parseNumber, trimNumber } from '@/lib/units';

type UseSavedSheetProps = {
  saved: SavedMeal | null;
  onClose: () => void;
  slots: MealSlot[];
  slotID?: string;
  at: () => Date;
  /** Open the full meal sheet with the scaled values, to change them before logging. */
  onCustomize: (n: Nutrients & { name: string; serving: { multiplier: number } }) => void;
};

const PRESETS = [0.5, 1, 1.5, 2];

export function UseSavedSheet(props: UseSavedSheetProps) {
  if (!props.saved) return null;
  return <UseSavedBody {...props} saved={props.saved} />;
}

function UseSavedBody({ saved, onClose, slots, slotID, at, onCustomize }: UseSavedSheetProps & { saved: SavedMeal }) {
  const addMeal = useNutritionStore((s) => s.addMeal);
  const renameSaved = useNutritionStore((s) => s.renameSaved);
  const deleteSaved = useNutritionStore((s) => s.deleteSaved);
  const [name, setName] = useState(saved.name);
  const [mult, setMult] = useState('1');
  const [slot, setSlot] = useState(slotID ?? slots[0]?.id ?? '');
  const by = Math.max(0, parseNumber(mult) ?? 1);
  const scaled = scaleNutrients(saved, by);
  const label = name.trim() || saved.name;

  const commitName = () => {
    if (label !== saved.name) renameSaved(saved.id, label);
  };

  const log = () => {
    commitName();
    const now = new Date().toISOString();
    addMeal({
      ...scaled,
      profileID: saved.profileID,
      slotID: slot,
      name: by === 1 ? label : `${label} × ${trimNumber(by, 2)}`,
      image: saved.image,
      eatenAt: at().toISOString(),
      source: 'repeat',
      serving: { multiplier: by },
      createdAt: now,
      updatedAt: now,
    });
    Presets.System.notificationSuccess();
    onClose();
  };

  return (
    <Sheet
      open
      onClose={() => {
        commitName();
        onClose();
      }}
      title="Saved meal"
      subtitle="Pick a serving size and log it, or rename it."
      footer={
        <View className="gap-2">
          <MintButton label={`Log ${trimNumber(by, 2)} serving${by === 1 ? '' : 's'}`} icon="check" onPress={log} disabled={by <= 0} />
          <View className="flex-row gap-2">
            <MintButton
              label="Adjust first"
              icon="pencil-outline"
              variant="ghost"
              className="flex-1"
              onPress={() => {
                commitName();
                onCustomize({ ...scaled, name: by === 1 ? label : `${label} × ${trimNumber(by, 2)}`, serving: { multiplier: by } });
              }}
            />
            <MintButton
              label="Remove"
              icon="trash-can-outline"
              variant="ghost"
              onPress={() =>
                confirmDelete({
                  title: `Remove ${saved.name}?`,
                  message: 'Logged meals stay in your history.',
                  confirmLabel: 'Remove',
                  onConfirm: () => {
                    deleteSaved(saved.id);
                    onClose();
                  },
                })
              }
            />
          </View>
        </View>
      }>
      <FieldInput label="Name" value={name} onChangeText={setName} placeholder={saved.name} />
      <View className="gap-2">
        <Text className="text-xs text-muted">Servings</Text>
        <View className="flex-row flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <Chip key={p} label={`× ${p}`} tone="violet" selected={by === p} onPress={() => setMult(String(p))} />
          ))}
          <FieldInput className="w-28" value={mult} onChangeText={setMult} numeric unit="×" placeholder="1" />
        </View>
      </View>
      <View className="gap-2">
        <Text className="text-xs text-muted">Slot</Text>
        <View className="flex-row flex-wrap gap-2">
          {slots.map((s) => (
            <Chip key={s.id} label={s.label ? `${s.name} · ${s.label}` : s.name} selected={slot === s.id} onPress={() => setSlot(s.id)} />
          ))}
        </View>
      </View>
      <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-sm font-semibold text-foreground">
          {Math.round(scaled.calories)} cal · {trimNumber(scaled.protein, 1)} g protein
        </Text>
        <Text className="text-xs text-muted">
          {trimNumber(scaled.carbs, 1)} g carbs · {trimNumber(netCarbs(scaled), 1)} g net · {trimNumber(scaled.fat, 1)} g fat · micros scaled the same
        </Text>
      </View>
    </Sheet>
  );
}
