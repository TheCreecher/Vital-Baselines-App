import { useState } from 'react';
import { View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot } from '@/features/nutrition/types/nutrition';
import { confirmDelete } from '@/lib/confirm';

type SlotSheetProps = {
  /** null = closed, 'new' = add a slot, otherwise the slot being edited. */
  target: MealSlot | 'new' | null;
  profileID: string;
  onClose: () => void;
  onAddMeal: (slot: MealSlot) => void;
};

export function SlotSheet({ target, profileID, onClose, onAddMeal }: SlotSheetProps) {
  if (!target) return null;
  return <Body key={target === 'new' ? 'new' : target.id} target={target} profileID={profileID} onClose={onClose} onAddMeal={onAddMeal} />;
}

function Body({ target, profileID, onClose, onAddMeal }: SlotSheetProps & { target: MealSlot | 'new' }) {
  const addSlot = useNutritionStore((s) => s.addSlot);
  const renameSlot = useNutritionStore((s) => s.renameSlot);
  const deleteSlot = useNutritionStore((s) => s.deleteSlot);
  const isNew = target === 'new';
  const [label, setLabel] = useState(isNew ? '' : target.label);
  const save = () => {
    const l = label.trim() || 'Snack';
    if (isNew) addSlot(profileID, l);
    else renameSlot(target.id, l);
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={isNew ? 'Add a meal slot' : `${target.name} options`}
      subtitle={isNew ? 'A custom slot, like a mid-shift snack or a post-workout shake.' : 'Rename the slot, log into it or remove it.'}
      footer={<MintButton label={isNew ? 'Add slot' : 'Save name'} icon="check" onPress={save} />}>
      <FieldInput label="Slot label" value={label} onChangeText={setLabel} placeholder="e.g. Mid-Shift" autoFocus={isNew} />
      {isNew ? null : (
        <View className="gap-2">
          <MintButton label="Log a meal here" icon="plus" variant="ghost" onPress={() => { onClose(); onAddMeal(target); }} />
          <MintButton
            label="Delete slot"
            icon="trash-can-outline"
            variant="ghost"
            onPress={() =>
              confirmDelete({
                title: `Delete ${target.name}?`,
                message: 'Meals logged in this slot are deleted too.',
                onConfirm: () => { deleteSlot(target.id); onClose(); },
              })
            }
          />
        </View>
      )}
    </Sheet>
  );
}
